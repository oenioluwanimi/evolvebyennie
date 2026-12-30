/**
 * bloom (Start a project): from one seed point, lines grow outward and branch — a beginning.
 * orbit (The Lab): a few bodies on interfering orbits, leaving light trails — an experiment.
 */
import type { Scene } from './host';
import { clamp, dot, rng } from './kit';

interface Stem {
  a: number;
  len: number;
  bend: number;
  depth: number;
  from: number; // parent index or -1
  at: number; // position along parent 0..1
  delay: number;
}
export const bloom: Scene<{ stems: Stem[] }> = {
  setup(_w, _h, seed) {
    const r = rng(seed + 91);
    const stems: Stem[] = [];
    for (let i = 0; i < 14; i++) stems.push({ a: (i / 14) * Math.PI * 2 + r() * 0.3, len: 0.18 + r() * 0.22, bend: (r() - 0.5) * 0.8, depth: 0, from: -1, at: 0, delay: r() * 0.3 });
    for (let k = 0; k < 2; k++) {
      const n = stems.length;
      for (let i = 0; i < n; i++) {
        if (stems[i]!.depth !== k || r() < 0.35) continue;
        stems.push({ a: stems[i]!.a + (r() < 0.5 ? -1 : 1) * (0.4 + r() * 0.5), len: stems[i]!.len * (0.45 + r() * 0.2), bend: (r() - 0.5) * 0.8, depth: k + 1, from: i, at: 0.45 + r() * 0.4, delay: 0.3 + k * 0.25 + r() * 0.2 });
      }
    }
    return { stems };
  },
  draw(f, s) {
    const { ctx, t, ink, w, h } = f;
    const cx = w * (0.7 + (f.px - 0.5) * 0.03 * f.pin);
    const cy = h * (0.52 + (f.py - 0.5) * 0.03 * f.pin);
    const S = Math.min(w, h) * 1.1;
    const breathe = 1 + Math.sin(t * 0.6) * 0.02 + f.vel * 0.08;
    const pts: [number, number, number, number][] = [];
    const pointAt = (i: number, u: number): [number, number] => {
      const st = s.stems[i]!;
      const [ox, oy] = st.from < 0 ? [cx, cy] : pointAt(st.from, st.at);
      const L = st.len * S * breathe;
      const a = st.a + st.bend * u + Math.sin(t * 0.4 + i) * 0.04;
      return [ox + Math.cos(a) * L * u, oy + Math.sin(a) * L * u];
    };
    s.stems.forEach((st, i) => {
      const grow = clamp((f.intro * 1.4 - st.delay) / 0.6);
      if (grow <= 0) return;
      ctx.beginPath();
      for (let k = 0; k <= 20; k++) {
        const [x, y] = pointAt(i, (k / 20) * grow);
        if (k) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.globalAlpha = f.alpha * (st.depth === 0 ? 0.8 : 0.5);
      ctx.strokeStyle = st.depth === 0 ? ink.a : ink.b;
      ctx.lineWidth = st.depth === 0 ? 1.3 : 1;
      ctx.stroke();
      const tip = pointAt(i, grow);
      pts.push([tip[0], tip[1], st.depth, grow]);
    });
    for (const [x, y, d, g] of pts) {
      ctx.globalAlpha = f.alpha * g;
      dot(ctx, x, y, d === 0 ? 3 : 2, d === 2 ? ink.hot : ink.accent);
    }
    ctx.globalAlpha = f.alpha;
    dot(ctx, cx, cy, 5, ink.hot);
  },
};

export const orbit: Scene<{ bodies: { r: number; s: number; p: number; e: number; c: number }[] }> = {
  trails: 0.94,
  setup(_w, _h, seed) {
    const r = rng(seed + 101);
    return { bodies: Array.from({ length: 7 }, (_, i) => ({ r: 0.12 + i * 0.05, s: (0.3 + r() * 0.5) * (i % 2 ? -1 : 1), p: r() * 6, e: 0.4 + r() * 0.5, c: i % 3 })) };
  },
  draw(f, s) {
    const { ctx, t, ink, w, h } = f;
    const cx = w * (0.68 + (f.px - 0.5) * 0.05 * f.pin);
    const cy = h * (0.5 + (f.py - 0.5) * 0.05 * f.pin);
    const M = Math.min(w, h);
    const cols = [ink.a, ink.accent, ink.hot];
    s.bodies.forEach((b, i) => {
      const a = t * b.s * (1 + f.vel * 2) + b.p;
      const R = b.r * M * (0.6 + 0.4 * f.intro);
      const x = cx + Math.cos(a) * R + Math.cos(a * 3 + i) * R * 0.12;
      const y = cy + Math.sin(a) * R * b.e + Math.sin(a * 2 + i) * R * 0.1;
      ctx.globalAlpha = f.alpha * f.intro;
      dot(ctx, x, y, 2 + (i % 3), cols[b.c]!);
    });
    // The instrument: a reticle at the centre.
    ctx.globalAlpha = f.alpha * 0.08;
    ctx.strokeStyle = ink.a;
    ctx.beginPath();
    ctx.arc(cx, cy, M * 0.06, 0, Math.PI * 2);
    ctx.stroke();
  },
};
