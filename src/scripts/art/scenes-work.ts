/**
 * Project environments for the work exhibition: each project transforms the room it is shown in.
 *   circuit — TY Tech: technological and energetic; traces and fast signals
 *   breath  — Quest Calm: organic and human; soft forms that breathe in and out
 */
import type { Scene } from './host';
import { clamp, dot, easeInOut, noise, rng } from './kit';

interface Trace {
  pts: [number, number][];
  len: number;
  phase: number;
  speed: number;
}
export const circuit: Scene<{ traces: Trace[] }> = {
  setup(w, h, seed) {
    const r = rng(seed + 71);
    const step = 28;
    const traces: Trace[] = [];
    for (let i = 0; i < 46; i++) {
      let x = Math.round((r() * w) / step) * step;
      let y = Math.round((r() * h) / step) * step;
      const pts: [number, number][] = [[x, y]];
      let dir = r() < 0.5 ? 0 : 1;
      const n = 3 + Math.floor(r() * 5);
      for (let k = 0; k < n; k++) {
        const L = (2 + Math.floor(r() * 7)) * step * (r() < 0.5 ? -1 : 1);
        if (dir === 0) x += L;
        else y += L;
        // 45° jogs, as on a board.
        if (r() < 0.4) {
          const j = step * (r() < 0.5 ? -1 : 1);
          x += j;
          y += j;
        }
        pts.push([x, y]);
        dir = 1 - dir;
      }
      let len = 0;
      for (let k = 1; k < pts.length; k++) len += Math.hypot(pts[k]![0] - pts[k - 1]![0], pts[k]![1] - pts[k - 1]![1]);
      traces.push({ pts, len, phase: r(), speed: 0.3 + r() * 0.7 });
    }
    return { traces };
  },
  draw(f, s) {
    const { ctx, t, ink, w, h } = f;
    const px = f.px * w;
    const py = f.py * h;
    ctx.lineJoin = 'round';
    for (const tr of s.traces) {
      const [x0, y0] = tr.pts[0]!;
      const near = Math.exp(-((x0 - px) ** 2 + (y0 - py) ** 2) / 60000) * f.pin;
      ctx.globalAlpha = f.alpha * f.intro * (0.22 + near * 0.5);
      ctx.strokeStyle = ink.a;
      ctx.lineWidth = 1;
      ctx.beginPath();
      tr.pts.forEach(([x, y], k) => (k ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
      ctx.stroke();
      ctx.globalAlpha = f.alpha * f.intro * 0.7;
      dot(ctx, x0, y0, 2.2, ink.b);
      // A signal races along the trace, faster with scroll and pointer energy.
      const u = (t * tr.speed * (0.5 + f.vel * 2 + near) + tr.phase) % 1;
      let d = u * tr.len;
      for (let k = 1; k < tr.pts.length; k++) {
        const [ax, ay] = tr.pts[k - 1]!;
        const [bx, by] = tr.pts[k]!;
        const seg = Math.hypot(bx - ax, by - ay);
        if (d <= seg) {
          const q = d / seg;
          const x = ax + (bx - ax) * q;
          const y = ay + (by - ay) * q;
          const tail = Math.min(46, d);
          const tx = x - ((bx - ax) / seg) * tail;
          const ty = y - ((by - ay) / seg) * tail;
          const g = ctx.createLinearGradient(tx, ty, x, y);
          g.addColorStop(0, 'rgba(0,0,0,0)');
          g.addColorStop(1, ink.accent);
          ctx.globalAlpha = f.alpha * f.intro;
          ctx.strokeStyle = g;
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(tx, ty);
          ctx.lineTo(x, y);
          ctx.stroke();
          dot(ctx, x, y, 2, ink.hot);
          break;
        }
        d -= seg;
      }
    }
  },
};

export const breath: Scene<{ seeds: { x: number; y: number; r: number; z: number }[] }> = {
  setup(w, h, seed) {
    const r = rng(seed + 81);
    return { seeds: Array.from({ length: 26 }, () => ({ x: r() * w, y: r() * h, r: 1 + r() * 2.5, z: r() })) };
  },
  draw(f, s) {
    const { ctx, t, ink, w, h } = f;
    // Four seconds in, four out — the breathing rhythm the Quest Calm site itself teaches.
    const cyc = (t % 8) / 8;
    const b = f.reduced ? 0.6 : cyc < 0.5 ? easeInOut(cyc * 2) : 1 - easeInOut((cyc - 0.5) * 2);
    const cx = w * (0.62 + (f.px - 0.5) * 0.04 * f.pin);
    const cy = h * (0.5 + (f.py - 0.5) * 0.04 * f.pin);
    const R = Math.min(w, h) * (0.16 + b * 0.08);
    for (let k = 0; k < 9; k++) {
      ctx.beginPath();
      const rr = R * (1 + k * 0.32);
      for (let i = 0; i <= 96; i++) {
        const a = (i / 96) * Math.PI * 2;
        const n = noise(Math.cos(a) * 1.2 + k * 0.3, Math.sin(a) * 1.2, t * 0.18 + k * 0.1);
        const r = rr * (1 + n * 0.08 * (1 + k * 0.15));
        const x = cx + Math.cos(a) * r;
        const y = cy + Math.sin(a) * r * 0.92;
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.closePath();
      ctx.globalAlpha = f.alpha * f.intro * clamp(0.55 - k * 0.055);
      ctx.strokeStyle = k === 0 ? ink.accent : ink.a;
      ctx.lineWidth = k === 0 ? 1.6 : 1;
      ctx.stroke();
      if (k === 0) {
        ctx.globalAlpha = f.alpha * f.intro * 0.08;
        ctx.fillStyle = ink.accent;
        ctx.fill();
      }
    }
    // Slow motes drift upward, like dust in a quiet room.
    for (const m of s.seeds) {
      const y = (((m.y - t * (6 + m.z * 10)) % h) + h) % h;
      ctx.globalAlpha = f.alpha * f.intro * (0.2 + m.z * 0.4);
      dot(ctx, m.x + Math.sin(t * 0.3 + m.z * 9) * 14, y, m.r, ink.b);
    }
  },
};
