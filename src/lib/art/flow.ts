/**
 * Generative line geometry shared by the hero (WebGL) and its static SVG fallback.
 *
 * The flow lines are streamlines of ideal (potential) flow past a cylinder: the lines a
 * fluid traces as it parts around an obstacle. ψ = y · (1 − R² / r²). Each line keeps a
 * constant ψ, so the set reads as one coherent current bending around the sculpture —
 * designed, not scribbled. Pure maths, no DOM or three.js, so it runs at build time too.
 */

export type Pt = [number, number];

/** Solve ψ(x, y) = c for y on the side of the cylinder that matches the sign of c. */
function solveY(x: number, c: number, R: number): number {
  const sign = c < 0 ? -1 : 1;
  const k = Math.abs(c);
  const R2 = R * R;
  // ψ grows monotonically with y outside the cylinder, so bisection is robust.
  let lo = Math.sqrt(Math.max(0, R2 - x * x)) + 1e-4;
  let hi = k + R;
  const psi = (y: number) => y * (1 - R2 / (x * x + y * y));
  for (let i = 0; i < 36; i++) {
    const mid = (lo + hi) / 2;
    if (psi(mid) < k) lo = mid;
    else hi = mid;
  }
  return sign * (lo + hi) / 2;
}

/** One streamline from x0 to x1, in coordinates centred on the obstacle. */
export function streamline(c: number, R: number, x0: number, x1: number, samples: number): Pt[] {
  const pts: Pt[] = [];
  for (let i = 0; i < samples; i++) {
    const x = x0 + ((x1 - x0) * i) / (samples - 1);
    pts.push([x, solveY(x, c, R)]);
  }
  return pts;
}

/** The ψ values used for the hero current, as multiples of the obstacle radius. */
export const FLOW_LEVELS = [-2.3, -1.55, -1.02, -0.62, -0.3, -0.09, 0.14, 0.38, 0.72, 1.12, 1.62, 2.4] as const;

/** SVG path data for a polyline. */
export function toPath(pts: Pt[], precision = 2): string {
  return pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(precision)} ${y.toFixed(precision)}`).join('');
}
