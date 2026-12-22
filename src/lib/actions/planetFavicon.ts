import type { ThemeName } from '../types';

const size = 32;
const frameCount = 32;
const palettes = {
  pixel: ['#09281f', '#106849', '#21b875', '#45f1a0', '#bcffde'],
  'pixel-light': ['#401906', '#8e370b', '#c56220', '#f7a862', '#ffe2b0'],
};

function makeFrame(
  ctx: CanvasRenderingContext2D,
  colors: string[],
  angle: number,
) {
  ctx.clearRect(0, 0, size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x + 0.5 - size / 2) / 10;
      const dy = (size / 2 - y - 0.5) / 10;
      const u = dx * 0.91 + dy * 0.415;
      const v = dy * 0.91 - dx * 0.415;
      const radius = Math.hypot(u, v);
      const ring = Math.hypot(u, v / 0.36);
      let tone = -1;
      if (radius < 1) {
        const z = Math.sqrt(1 - radius ** 2);
        const latitude = 0.933 * v + 0.36 * z;
        const longitude = Math.atan2(u, 0.933 * z - 0.36 * v) - angle;
        const stripe = Math.sin(
          latitude * 14 + 1.4 * Math.sin(longitude * 3 + latitude * 5),
        );
        const light = 0.85 * v - 0.4 * u + 0.4 * z;
        tone = Math.round(1.45 + 1.64 * light + 0.74 * stripe);
        if (radius > 0.93) tone = 0;
      }
      if (ring > 1.13 && ring < 1.7 && (radius >= 1 || v < 0)) {
        const glint = Math.cos(Math.atan2(v / 0.36, u) - angle);
        tone = ring < 1.28 || ring > 1.57 ? 0 : glint > 0.78 ? 4 : 2;
      }
      if (tone < 0 && radius >= 1) continue;
      ctx.fillStyle = colors[Math.max(0, Math.min(4, tone))];
      ctx.fillRect(x, y, 1, 1);
    }
  }
  return ctx.canvas.toDataURL();
}

export function animateFavicon(theme: ThemeName) {
  const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!icon || !ctx) return;
  const original = icon.href;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  const frames: string[] = [];
  let index = 0;
  let timer: number | undefined;

  const render = () => {
    frames[index] ??= makeFrame(
      ctx,
      palettes[theme],
      (index * Math.PI * 2) / frameCount,
    );
    icon.href = frames[index];
    index = (index + 1) % frameCount;
  };

  function sync() {
    window.clearInterval(timer);
    if (document.hidden) return;
    if (reduced.matches) index = 0;
    render();
    if (!reduced.matches) timer = window.setInterval(render, 300);
  }

  sync();
  reduced.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  return () => {
    window.clearInterval(timer);
    reduced.removeEventListener('change', sync);
    document.removeEventListener('visibilitychange', sync);
    icon.href = original;
  };
}
