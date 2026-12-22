import { tick } from 'svelte';
import { theme } from '../stores/theme.svelte';
import { BAYER_4X4 } from './bayer';
import { ditherWipe, currentBackground } from './ditherWipe';

let busy = false;
let mask: string | undefined;

function createMask() {
  const canvas = document.createElement('canvas');
  const size = 160;
  const scale = 6;
  canvas.width = canvas.height = size * scale;
  const context = canvas.getContext('2d');
  if (!context) return;

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const distance = Math.hypot(x + 0.5 - size / 2, y + 0.5 - size / 2);
      const threshold = BAYER_4X4[y % 4][x % 4];
      if (distance + threshold < size / 2) {
        context.fillRect(x * scale, y * scale, scale, scale);
      }
    }
  }
  return `url("${canvas.toDataURL()}")`;
}

export async function runThemeToggle(origin: HTMLElement, onSwap?: () => void) {
  if (busy) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    theme.toggle();
    return;
  }

  busy = true;
  const swap = () => {
    theme.toggle();
    onSwap?.();
  };
  const root = document.documentElement;
  try {
    mask ??= createMask();
    if (
      !document.startViewTransition ||
      !mask ||
      !CSS.supports('mask-size', '1px')
    ) {
      await ditherWipe(currentBackground(), swap);
      return;
    }

    const rect = origin.getBoundingClientRect();
    const x = rect.left + rect.width / 2;
    const y = rect.top + rect.height / 2;
    const radius = Math.hypot(
      Math.max(x, innerWidth - x),
      Math.max(y, innerHeight - y),
    );
    const frame = (r: number) => ({
      maskSize: `${2 * r}px ${2 * r}px`,
      maskPosition: `${x - r}px ${y - r}px`,
    });

    root.style.setProperty('--theme-mask', mask);
    const transition = document.startViewTransition(async () => {
      swap();
      await tick();
    });
    await transition.ready.then(
      () => {
        root.animate([frame(0), frame(radius * 1.26)], {
          duration: 850,
          easing: 'cubic-bezier(.34, 0, .15, 1)',
          pseudoElement: '::view-transition-new(root)',
          fill: 'both',
        });
      },
      () => {},
    );
    await transition.finished;
  } finally {
    root.style.removeProperty('--theme-mask');
    busy = false;
  }
}
