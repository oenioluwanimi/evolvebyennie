/** Small drawing toolkit shared by the art scenes. */
export const rng = (seed: number) => {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const ease = (x: number) => 1 - Math.pow(1 - clamp(x), 3);
export const easeInOut = (x: number) => {
  const t = clamp(x);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
/** Cheap smooth noise from layered sines — plenty for drifting lines. */
export const noise = (x: number, y: number, t: number) =>
  (Math.sin(x * 1.7 + t * 0.6) + Math.sin(y * 2.3 - t * 0.4 + x * 0.6) + Math.sin((x + y) * 1.1 + t * 0.9)) / 3;

export function line(ctx: CanvasRenderingContext2D, x1: number, y1: number, x2: number, y2: number) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

/** A streak of light: bright head, fading tail — the site's "speed line". */
export function streak(ctx: CanvasRenderingContext2D, x: number, y: number, tx: number, ty: number, color: string, width = 1.2) {
  const g = ctx.createLinearGradient(tx, ty, x, y);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, color);
  ctx.strokeStyle = g;
  ctx.lineWidth = width;
  line(ctx, tx, ty, x, y);
}

export function dot(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
}

/** A point travelling around a rectangle's perimeter (0..1). */
export function perimeter(x: number, y: number, w: number, h: number, u: number) {
  const p = (((u % 1) + 1) % 1) * 2 * (w + h);
  if (p < w) return [x + p, y] as const;
  if (p < w + h) return [x + w, y + p - w] as const;
  if (p < 2 * w + h) return [x + w - (p - w - h), y + h] as const;
  return [x, y + h - (p - 2 * w - h)] as const;
}

export const font = () => getComputedStyle(document.documentElement).getPropertyValue('--font-display').trim() || 'sans-serif';
export const serif = () => getComputedStyle(document.documentElement).getPropertyValue('--font-serif').trim() || 'serif';
