<script lang="ts">
  import { onMount } from 'svelte';
  import { createRenderer, type SceneMotion } from '../actions/ditherRenderer';
  import { createSphereMagnet, HIDDEN, type SphereRect } from '../actions/heroSphere';

  interface Props {
    scroll: number;
    theme: string;
    hovered: boolean;
    onPull: (x: number, y: number) => void;
    onSphere: (rect: SphereRect) => void;
  }

  let { scroll, theme, hovered, onSphere, onPull }: Props = $props();
  let canvas: HTMLCanvasElement;
  let supported = $state(true);
  let renderer: ReturnType<typeof createRenderer>;
  const motion: SceneMotion = {
    time: 0,
    x: 0,
    y: 0,
    fieldX: 0,
    fieldY: 0,
    fieldStrength: 0,
    pullX: 0,
    pullY: 0,
    scroll: 0,
    hover: 0,
    pulse: 0,
    entrance: 1,
  };

  export function pulse() {
    motion.pulse = 1;
  }

  $effect(() => {
    void theme;
    renderer?.applyTheme();
    renderer?.draw(motion);
  });

  onMount(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const magnet = createSphereMagnet();
    let sphere = HIDDEN;
    let pointer: { x: number; y: number } | null = null;
    let targetX = 0;
    let targetY = 0;
    let visible = true;
    let frame = 0;
    let previous = 0;
    let intro = 0;

    function setPull(x: number, y: number) {
      if (motion.pullX === x && motion.pullY === y) return;
      motion.pullX = x;
      motion.pullY = y;
      onPull(x, y);
    }

    function render(now: number) {
      if (!renderer) return;
      const dt = previous ? Math.min((now - previous) / 1000, 0.08) : 0;
      previous = now;
      const offset = magnet.update(sphere, pointer, dt);
      setPull(offset.x, offset.y);
      if (pointer) {
        const follow = 1 - Math.exp(-14 * dt);
        const aspect = window.innerWidth / window.innerHeight;
        motion.fieldX += (targetX * aspect - motion.fieldX) * follow;
        motion.fieldY += (targetY - scroll - motion.fieldY) * follow;
      }
      const active = pointer ? 1 : 0;
      motion.fieldStrength += (active - motion.fieldStrength) * (1 - Math.exp(-10 * dt));
      motion.time += dt;
      intro = Math.min(1, intro + dt / 1.45);
      motion.entrance = (1 - intro) ** 4;
      motion.x += (targetX - motion.x) * (1 - Math.exp(-5 * dt));
      motion.y += (targetY - motion.y) * (1 - Math.exp(-5 * dt));
      motion.hover += (Number(hovered) - motion.hover) * (1 - Math.exp(-8 * dt));
      motion.pulse *= Math.exp(-4 * dt);
      motion.scroll = Math.min(1, Math.max(0, scroll));
      renderer.draw(motion);
      frame = requestAnimationFrame(render);
    }

    function syncPlayback() {
      cancelAnimationFrame(frame);
      previous = 0;
      if (!visible || document.hidden || reduced.matches) {
        resetPointer();
        motion.fieldStrength = 0;
        magnet.reset();
        setPull(0, 0);
      }
      if (!visible || !renderer || document.hidden) return;
      if (reduced.matches) {
        intro = 1;
        Object.assign(motion, { entrance: 0, x: 0, y: 0, hover: 0, pulse: 0, scroll: 0 });
        renderer.draw(motion);
      } else {
        frame = requestAnimationFrame(render);
      }
    }

    function resize() {
      if (!renderer) return;
      resetPointer();
      motion.fieldStrength = 0;
      sphere = renderer.resize();
      magnet.reset();
      setPull(0, 0);
      onSphere(sphere);
      renderer.draw(motion);
    }

    function dispose() {
      cancelAnimationFrame(frame);
      renderer?.destroy();
      renderer = undefined;
    }

    function stop() {
      dispose();
      supported = false;
      onSphere(HIDDEN);
    }

    function initialize() {
      try {
        renderer = createRenderer(canvas);
      } catch (error) {
        console.error('[DitherField]', error);
      }
      if (!renderer) return stop();
      supported = true;
      renderer.applyTheme();
      resize();
      syncPlayback();
    }

    function handleLoss(event: Event) {
      event.preventDefault();
      stop();
    }

    function handlePointer(event: PointerEvent) {
      if (!visible || reduced.matches) return;
      if (event.pointerType === 'touch') return resetPointer();

      targetX = event.clientX / window.innerWidth - 0.5;
      targetY = 0.5 - event.clientY / window.innerHeight;
      if (!pointer) {
        motion.fieldX = targetX * window.innerWidth / window.innerHeight;
        motion.fieldY = targetY - scroll;
      }
      pointer = { x: event.clientX, y: event.clientY };
    }

    function resetPointer() {
      pointer = null;
      targetX = targetY = 0;
    }

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      syncPlayback();
    });
    const sizing = new ResizeObserver(resize);
    observer.observe(canvas);
    sizing.observe(canvas);
    canvas.addEventListener('webglcontextlost', handleLoss);
    canvas.addEventListener('webglcontextrestored', initialize);
    document.addEventListener('visibilitychange', syncPlayback);
    reduced.addEventListener('change', syncPlayback);
    window.addEventListener('pointermove', handlePointer);
    window.addEventListener('blur', resetPointer);
    document.addEventListener('pointerleave', resetPointer);
    initialize();

    return () => {
      dispose();
      observer.disconnect();
      sizing.disconnect();
      canvas.removeEventListener('webglcontextlost', handleLoss);
      canvas.removeEventListener('webglcontextrestored', initialize);
      document.removeEventListener('visibilitychange', syncPlayback);
      reduced.removeEventListener('change', syncPlayback);
      window.removeEventListener('pointermove', handlePointer);
      window.removeEventListener('blur', resetPointer);
      document.removeEventListener('pointerleave', resetPointer);
    };
  });
</script>

<canvas bind:this={canvas} class="field" class:field--off={!supported} aria-hidden="true"></canvas>

<style>
  .field {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    image-rendering: pixelated;
    pointer-events: none;
  }

  .field--off {
    visibility: hidden;
  }
</style>
