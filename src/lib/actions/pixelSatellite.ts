import { BAYER_4X4 } from './bayer';

function solarPanel(x: number, y: number, tilt: number, sweep: number) {
  const span = Math.abs(x);
  const across = y - x * 0.045;
  if (span < 27) {
    if (Math.abs(across) > 3) return 0;
    if (span > 22 && span < 24) return 0.38;
    return across < 0 ? 1 : 0.46;
  }

  if (span > 86) return 0;
  const edge = Math.abs(across) / tilt;
  const u = (span - 27) % 20;
  if (u > 19) return 0;
  if (edge > 17) return across > 0 && across < 17 * tilt + 2 ? 0.32 : 0;

  const reflection = Math.abs(x + across * 0.7 - sweep);
  const shine = Math.max(0, 1 - reflection / 19);
  if (edge > 15 || u < 1.5 || u > 17.5)
    return (across > 0 && edge > 15 ? 0.62 : 0.96) + shine;
  if (Math.abs(u - 9.5) < 0.75 || Math.abs(edge - 5) < 0.75)
    return 0.78 + shine;
  return 0.04 + shine ** 2 * 1.5 + (15 - across) * 0.003;
}

function transmission(u: number, v: number, phase: number) {
  if (Math.abs(u) > -v * 0.55 || v > -4) return 0;
  const radius = Math.sqrt(u * u + v * v);
  if (radius >= 32) return 0;
  const distance = phase * 20 - radius;
  if (distance < 0 || distance > 18 || distance % 8 > 2) return 0;
  return Math.min(1.5, (32 - radius) / 14);
}

function dish(u: number, v: number, phase: number) {
  const span = Math.abs(u);
  if (v < -19) return transmission(u, v + 16, phase);
  if (span < 3 && Math.abs(v + 16) < 2.5) return phase < 1.2 ? 2 : 0.9;
  if (v < 0 && v > -16 && Math.abs(span - (v + 16) * 0.76) < 0.9) return 0.95;
  const rim = (u / 21) ** 2 + (v / 8) ** 2;
  if (rim < 0.78) return 0.06 + rim * 0.26 + (u + v) * 0.012;
  if (rim < 1) return 1.35 - u * 0.02;
  if (v > 0 && (u / 21) ** 2 + (v / 15) ** 2 < 1) return 0.58 - u * 0.026;
  return 0;
}

function body(x: number, y: number) {
  const span = Math.abs(x);
  const edge = y + Math.max(0, span - 10) * 0.4;
  if (span < 8 && y < -15 && y > -26) return 0.65;
  if (edge > -17 && edge < 18) {
    if (edge < -14 || edge > 15) return 0.98;
    if (Math.abs(edge) > 12) return 0.16;
    if (span > 17.5 || Math.abs(span - 10) < 1) return 0.86;
    if (x < -10) return 0.72 - (Math.floor(y) % 4 === 0 ? 0.3 : 0);
    if (x > 10) return 0.17;
    if (Math.abs(y) < 8 && span < 8) {
      if (Math.abs(y) > 6 || span > 6) return 0.95;
      const r = Math.hypot(x, y);
      if (r > 3 && r < 5) return 0.67 - y * 0.1;
      return r < 2 ? 1 : 0;
    }
    return 0.44 - x * 0.02;
  }
  if (y > 18 && y < 24 && span < 12) return span % 4 < 2 ? 0.9 : 0.32;
  if (y >= 24 && y < 33 && span < 5 + (y - 24) * 0.55)
    return y > 30 ? 1 : 0.53 - x * 0.06;
  if (Math.abs(span - 15) < 0.85 && y > 13 && y < 35) return 0.83;
  return 0;
}

function satelliteRenderer(
  canvas: HTMLCanvasElement,
  ctx: CanvasRenderingContext2D,
) {
  const { width, height } = canvas;
  const frame = ctx.createImageData(width, height);
  const pixels = new Uint32Array(frame.data.buffer);
  const style = getComputedStyle(canvas);
  ctx.fillStyle = style.color;
  ctx.fillRect(0, 0, 1, 1);
  ctx.fillStyle = style.getPropertyValue('--color-primary-100');
  ctx.fillRect(1, 0, 1, 1);
  const [base, highlight] = new Uint32Array(
    ctx.getImageData(0, 0, 2, 1).data.buffer,
  );

  return (time: number, aim: number) => {
    const c = Math.cos(aim);
    const s = Math.sin(aim);
    const phase = time % 4.6;
    const tilt = Math.cos(0.52 + 0.36 * Math.sin(time * 0.85));
    const sweep = ((time + 0.6) % 5.8) * 56 - 114;

    for (let row = 0; row < height; row++) {
      const dy = row - height / 2;
      for (let col = 0; col < width; col++) {
        const dx = col - width / 2;
        const x = dx * 0.9 - dy * 0.44;
        const y = dx * 0.44 + dy * 0.9;
        let shade = 0;
        if (y < -10 && Math.abs(x) < 68) {
          const u = x * c - (y + 21) * s;
          const v = (y + 21) * c + x * s + 12;
          shade = dish(u, v, phase);
        }
        if (!shade && y >= -26 && y < 36) {
          shade = Math.abs(x) < 19 ? body(x, y) : solarPanel(x, y, tilt, sweep);
        }

        const threshold = (BAYER_4X4[row % 4][col % 4] + 0.5) / 16;
        pixels[row * width + col] =
          shade > 1 + threshold ? highlight : shade > threshold ? base : 0;
      }
    }
    ctx.putImageData(frame, 0, 0);
  };
}

export function animateSatellite(canvas: HTMLCanvasElement, reduced: boolean) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const render = satelliteRenderer(canvas, ctx);
  let time = reduced ? 1.15 : 0;
  let aim = 0.24;
  render(time, aim);
  if (reduced) return;

  let pointer: { x: number; y: number } | undefined;
  let last = 0;
  let frame = 0;

  function track(event: PointerEvent) {
    pointer =
      event.pointerType === 'mouse'
        ? { x: event.clientX, y: event.clientY }
        : undefined;
  }

  function release() {
    pointer = undefined;
  }

  function tick(now: number) {
    frame = requestAnimationFrame(tick);
    if (now - last < 1000 / 30 - 1) return;
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    time += dt;
    let target = 0.24 + 0.31 * Math.sin(time * 0.94);
    if (pointer) {
      const rect = canvas.getBoundingClientRect();
      const dx = (pointer.x - rect.left) / rect.width - 0.5;
      const dy = (pointer.y - rect.top - rect.height / 2) / rect.width;
      const proximity = Math.max(0, Math.min(1, (1 - Math.hypot(dx, dy)) * 2));
      const angle = Math.atan2(-dx, Math.max(0.12, -dy)) - 0.46;
      target += (Math.max(-0.88, Math.min(0.82, angle)) - target) * proximity;
    }
    aim += (target - aim) * (1 - Math.exp(-dt * 5));
    render(time, aim);
  }

  const observer = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(frame);
    if (entry.isIntersecting) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
      window.addEventListener('pointermove', track);
    } else {
      window.removeEventListener('pointermove', track);
      release();
    }
  });
  observer.observe(canvas);
  document.documentElement.addEventListener('pointerleave', release);

  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    window.removeEventListener('pointermove', track);
    document.documentElement.removeEventListener('pointerleave', release);
  };
}
