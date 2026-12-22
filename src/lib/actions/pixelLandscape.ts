import { BAYER_4X4 } from './bayer';

function noise(x: number, y: number) {
  const value = Math.sin(x * 37.27 + y * 73.93) * 4731.9;
  return value - Math.floor(value);
}

const summitX = 0.316;
const summitY = 0.275;

export const domeFrames = 25;
export const domeSize = 48;

function dome(x: number, y: number, progress: number) {
  const opening = Math.min(1, progress * 1.5);
  const lift = Math.max(0, (progress - 0.42) / 0.58);
  const radius = 17;
  const r2 = x * x + y * y;
  if (r2 <= radius ** 2) {
    const z = Math.sqrt(radius ** 2 - r2);
    const seam = x + z * 0.58 * (1 - opening);
    const panel = Math.abs(seam) - (1 + opening * (11 - y * 0.2));
    if (panel >= 0) {
      if (panel < 1.2) return 0.92;
      return 0.18 + (z * 0.24 - x * 0.52 - y * 0.64) / radius;
    }
  }

  if (opening === 0) return 0;
  if (y > -4 && Math.abs(x) < 6) return 0.55;
  const angle = lift * 0.62;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const along = -x * s - (y + 4) * c;
  const across = x * c - (y + 4) * s;
  const tip = 1 + 22 * lift;
  if (along < -3 || along > tip) return 0;
  if (along > tip - 3 && Math.abs(across) < 5) return 1;
  if (Math.abs(across) > 3.5) return 0;
  if (along > tip - 4) return 0.3;
  if (Math.abs(along - 3) < 1) return 0.94;
  return 0.57 - across * 0.13;
}

function observatoryBase(x: number, y: number) {
  if (y < 0) return 0;
  if (y < 2 && Math.abs(x) < 19) return 0.85;
  if (y < 4) return 0;
  if (x >= 16 && x < 28 && y >= 8 && y < 20) {
    if (y < 10) return 0.5;
    return y < 15 && y > 11 && x % 4 < 2 ? 0.94 : 0.1;
  }
  if (Math.abs(x) >= 16 || y >= 15) return 0;
  if (y >= 6 && y < 9 && (x + 16) % 6 < 3) return 0.96;
  return 0.26 - x * 0.018;
}

function mountains(u: number, v: number, east: boolean) {
  let shade = 0;
  for (let i = 0; i < 3; i++) {
    const x = u + i * 3.7 + (east ? 0 : 2.65);
    const ridge =
      0.15 * Math.sin(12 * x) +
      0.07 * Math.sin(35 * x) +
      0.03 * Math.cos(73 * x);
    const profile = 0.24 + i * 0.23 + ridge + u * 0.36;
    let horizon = profile;
    if (east && i === 0) {
      const slope = Math.max(0, Math.abs(u - summitX) - 0.08);
      horizon = Math.max(summitY, Math.min(profile, summitY + 1.45 * slope));
      if (v < horizon)
        return observatoryBase((summitX - u) * 260, (v - summitY) * 156 + 14);
    }
    const depth = v - horizon;
    if (depth < 0) continue;
    const rock = Math.sin(60 * x + 18 * v + 2 * Math.sin(35 * x));
    shade =
      ((0.33 + rock * 0.12 + noise(u, v) * 0.2) * Math.exp(-depth * 6)) /
      (1 + i * 0.28);
  }
  return shade * (1 - u ** 2);
}

const painted = new WeakSet<HTMLCanvasElement>();

export function paintLandscape(
  canvas: HTMLCanvasElement,
  kind: 'west' | 'east' | 'dome',
) {
  const context = canvas.getContext('2d');
  if (!context) return;
  const { width, height } = canvas;

  context.fillStyle = getComputedStyle(canvas).color;
  if (painted.has(canvas)) {
    context.save();
    context.globalCompositeOperation = 'source-in';
    context.fillRect(0, 0, width, height);
    context.restore();
    return;
  }
  painted.add(canvas);
  for (let y = 0; y < height; y++) {
    const row = y % domeSize;
    const progress = Math.floor(y / domeSize) / (domeFrames - 1);
    if (kind === 'dome' && row >= 32) continue;
    for (let x = 0; x < width; x++) {
      let value: number;
      if (kind === 'dome') {
        value = dome(x + 0.5 - domeSize / 2, row + 0.5 - 32, progress);
      } else {
        value = mountains(
          (x + 0.5) / width,
          (y + 0.5) / height,
          kind === 'east',
        );
      }
      if (value > (BAYER_4X4[y % 4][x % 4] + 0.5) / 16) {
        context.fillRect(x, y, 1, 1);
      }
    }
  }
}
