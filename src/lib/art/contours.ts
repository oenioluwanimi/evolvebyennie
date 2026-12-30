/**
 * Contour lines of an imagined hill — the closing section's artwork ("where next?").
 * Each ring is a closed polar curve whose irregularity grows with height, so the set reads
 * like a survey map rather than a target. Deterministic, computed at build time.
 */
import { type Pt } from './flow';

export function contourRings(count = 16, samples = 160): Pt[][] {
  const rings: Pt[][] = [];
  for (let k = 0; k < count; k++) {
    const t = k / (count - 1);
    const r0 = 60 + Math.pow(t, 1.25) * 640;
    const pts: Pt[] = [];
    for (let i = 0; i <= samples; i++) {
      const a = (i / samples) * Math.PI * 2;
      const wobble =
        Math.sin(a * 2 + 0.6 + t * 1.3) * 0.09 +
        Math.sin(a * 3 - 1.1 + t * 2.1) * 0.06 * (0.4 + t) +
        Math.sin(a * 5 + t * 4) * 0.025 * t;
      const r = r0 * (1 + wobble);
      // Slightly flattened: a hill seen in low perspective.
      pts.push([Math.cos(a) * r * 1.35, Math.sin(a) * r * 0.62]);
    }
    rings.push(pts);
  }
  return rings;
}
