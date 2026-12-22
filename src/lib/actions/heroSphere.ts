export interface SphereLayout {
  centerX: number;
  centerY: number;
  radius: number;
}

export interface SphereRect {
  x: number;
  y: number;
  size: number;
}

export const HIDDEN: SphereRect = { x: 0, y: 0, size: 0 };

export function sphereLayout(width: number, height: number): SphereLayout {
  if (width <= 0 || height < 365) {
    return { centerX: 0, centerY: 0, radius: 0 };
  }
  const aspect = width / height;
  if (height < 530) {
    return {
      centerX: width < 640 ? 0 : aspect * 0.21,
      centerY: 0.29,
      radius: Math.min(0.113, 0.28 - 80 / height),
    };
  }
  if (width < 1000 || aspect < 1.2) {
    return {
      centerX: width < 640 ? 0 : aspect * 0.16,
      centerY: 0.285,
      radius: Math.min(0.115, aspect * 0.225, 0.17 - 40 / height),
    };
  }
  return {
    centerX: Math.min(0.294 * aspect, 0.32 + 205 / height),
    centerY: 0.235,
    radius: Math.min(0.15, 0.098 * aspect, 0.21 - 50 / height),
  };
}

export function sphereRect(
  layout: SphereLayout,
  width: number,
  height: number,
): SphereRect {
  if (layout.radius <= 0) return HIDDEN;
  const size = layout.radius * 2 * height;
  return {
    x: width / 2 + layout.centerX * height - size / 2,
    y: height / 2 - layout.centerY * height - size / 2,
    size,
  };
}

export function createSphereMagnet() {
  let x = 0;
  let y = 0;
  let vx = 0;
  let vy = 0;

  return {
    reset() {
      x = y = vx = vy = 0;
    },
    update(
      rect: SphereRect,
      pointer: { x: number; y: number } | null,
      dt: number,
    ) {
      const radius = rect.size / 2;
      const dx = pointer ? pointer.x - rect.x - radius : 0;
      const dy = pointer ? pointer.y + window.scrollY - rect.y - radius : 0;
      const distance = radius ? Math.hypot(dx, dy) / radius : 0;
      const pull = 0.42 * Math.max(0, 1 - (distance / 2.6) ** 2) ** 2;
      const room = Math.max(0, window.innerWidth - rect.x - 3 * radius);
      const targetX = Math.min(dx * pull, room);
      const targetY = dy * pull;

      const speed = pull > 0 ? 24 : 16;
      const decay = Math.exp(-speed * dt);
      const ax = vx + speed * (x - targetX);
      const ay = vy + speed * (y - targetY);
      x = targetX + (x - targetX + ax * dt) * decay;
      y = targetY + (y - targetY + ay * dt) * decay;
      vx = (vx - speed * ax * dt) * decay;
      vy = (vy - speed * ay * dt) * decay;
      return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10 };
    },
  };
}
