/**
 * Scenes for running a business: Email (pathways), Systems (network),
 * Care & Maintenance (mechanism) and Strategy (branches).
 */
import type { Scene } from './host';
import { clamp, dot, ease, easeInOut, line, rng, roundRect } from './kit';

/* ── Pathways: envelopes travelling curved routes, unfolding on arrival ── */
interface Route {
  pts: [number, number][];
  phase: number;
  speed: number;
}
const bez = (p: [number, number][], u: number): [number, number] => {
  const [a, b, c, d] = p as [[number, number], [number, number], [number, number], [number, number]];
  const v = 1 - u;
  return [
    v * v * v * a[0] + 3 * v * v * u * b[0] + 3 * v * u * u * c[0] + u * u * u * d[0],
    v * v * v * a[1] + 3 * v * v * u * b[1] + 3 * v * u * u * c[1] + u * u * u * d[1],
  ];
};
export const pathways: Scene<{ routes: Route[]; src: [number, number] }> = {
  setup(w, h, seed) {
    const r = rng(seed + 21);
    const src: [number, number] = [w * 0.3, h * 0.55];
    const routes = Array.from({ length: 9 }, (_, i) => {
      const ex = w * (0.72 + r() * 0.24);
      const ey = h * (0.12 + (i / 8) * 0.76);
      return {
        pts: [src, [w * (0.45 + r() * 0.1), h * (r() * 1)], [w * (0.55 + r() * 0.1), ey + (r() - 0.5) * h * 0.3], [ex, ey]] as [number, number][],
        phase: r(),
        speed: 0.07 + r() * 0.06,
      };
    });
    return { routes, src };
  },
  draw(f, s) {
    const { ctx, t, ink } = f;
    ctx.globalAlpha = f.alpha;
    const shown = f.intro;
    for (const rt of s.routes) {
      // The route draws itself in during the entrance.
      ctx.strokeStyle = ink.c;
      ctx.lineWidth = 1;
      ctx.beginPath();
      const steps = Math.max(2, Math.floor(40 * shown));
      for (let i = 0; i <= steps; i++) {
        const [x, y] = bez(rt.pts, (i / 40));
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      const end = rt.pts[3]!;
      ctx.globalAlpha = f.alpha * shown;
      dot(ctx, end[0], end[1], 2.5, ink.b);
      // Envelope in flight.
      const u = (t * (rt.speed + f.vel * 0.3 + f.scroll * 0.2) + rt.phase) % 1;
      if (u < shown) {
        const [x, y] = bez(rt.pts, u);
        const [x2, y2] = bez(rt.pts, Math.min(1, u + 0.01));
        const ang = Math.atan2(y2 - y, x2 - x);
        const open = ease((u - 0.88) / 0.12);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(ang * (1 - open));
        const ew = 22;
        const eh = 15;
        ctx.strokeStyle = u > 0.88 ? ink.accent : ink.a;
        ctx.lineWidth = 1.2;
        ctx.globalAlpha = f.alpha * (1 - open * 0.6);
        ctx.strokeRect(-ew / 2, -eh / 2, ew, eh);
        // The flap: closed V in flight, opening upward on arrival.
        ctx.beginPath();
        ctx.moveTo(-ew / 2, -eh / 2);
        ctx.lineTo(0, -eh / 2 + eh * 0.55 * (1 - open * 2));
        ctx.lineTo(ew / 2, -eh / 2);
        ctx.stroke();
        ctx.restore();
        // A trailing streak behind each envelope.
        ctx.globalAlpha = f.alpha * 0.6;
        const [tx, ty] = bez(rt.pts, Math.max(0, u - 0.08));
        const g = ctx.createLinearGradient(tx, ty, x, y);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(1, ink.hot);
        ctx.strokeStyle = g;
        line(ctx, tx, ty, x, y);
      }
      ctx.globalAlpha = f.alpha;
    }
    // The source: a soft, breathing pulse where messages begin.
    const [sx, sy] = s.src;
    const pulse = (t * 0.6) % 1;
    ctx.strokeStyle = ink.accent;
    ctx.globalAlpha = f.alpha * (1 - pulse) * shown;
    ctx.beginPath();
    ctx.arc(sx, sy, 8 + pulse * 40, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = f.alpha * shown;
    dot(ctx, sx, sy, 4, ink.accent);
  },
};

/* ── Network: nodes and workflows; packets move along connections ── */
interface Node {
  x: number;
  y: number;
  col: number;
}
export const network: Scene<{ nodes: Node[]; edges: [number, number, number][] }> = {
  setup(w, h, seed) {
    const r = rng(seed + 31);
    const cols = 5;
    const nodes: Node[] = [];
    for (let c = 0; c < cols; c++) {
      const n = c === 0 || c === cols - 1 ? 2 : 3 + Math.floor(r() * 2);
      for (let i = 0; i < n; i++) nodes.push({ x: w * (0.32 + (c / (cols - 1)) * 0.6), y: h * ((i + 1) / (n + 1)) + (r() - 0.5) * 30, col: c });
    }
    const edges: [number, number, number][] = [];
    nodes.forEach((a, i) =>
      nodes.forEach((b, j) => {
        if (b.col === a.col + 1 && r() < 0.6) edges.push([i, j, r()]);
      }),
    );
    return { nodes, edges };
  },
  draw(f, s) {
    const { ctx, t, ink, w, h } = f;
    const px = f.px * w;
    const py = f.py * h;
    // Nodes lean toward the pointer slightly, like a system responding to input.
    const pos = s.nodes.map((n) => {
      const d = Math.hypot(n.x - px, n.y - py);
      const k = Math.exp(-(d * d) / 30000) * f.pin * 18;
      return [n.x + ((px - n.x) / (d || 1)) * k, n.y + ((py - n.y) / (d || 1)) * k] as const;
    });
    ctx.globalAlpha = f.alpha;
    for (const [i, j, ph] of s.edges) {
      const a = pos[i]!;
      const b = pos[j]!;
      const colReveal = clamp(f.intro * 5 - s.nodes[i]!.col);
      if (colReveal <= 0) continue;
      // Orthogonal workflow connectors: out, across, in.
      const mx = a[0] + (b[0] - a[0]) * 0.5;
      ctx.strokeStyle = ink.c;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(mx, a[1]);
      ctx.lineTo(mx, b[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
      // A packet travels the connector.
      const u = (t * (0.25 + f.vel * 0.6 + f.scroll * 0.5) + ph) % 1;
      const L1 = mx - a[0];
      const L2 = Math.abs(b[1] - a[1]);
      const L3 = b[0] - mx;
      const L = L1 + L2 + L3;
      let d = u * L;
      let x: number;
      let y: number;
      if (d < L1) [x, y] = [a[0] + d, a[1]];
      else if ((d -= L1) < L2) [x, y] = [mx, a[1] + Math.sign(b[1] - a[1]) * d];
      else [x, y] = [mx + (d - L2), b[1]];
      ctx.globalAlpha = f.alpha * colReveal;
      dot(ctx, x, y, 2, ph > 0.7 ? ink.accent : ink.hot);
      ctx.globalAlpha = f.alpha;
    }
    pos.forEach(([x, y], i) => {
      const n = s.nodes[i]!;
      const rev = clamp(f.intro * 5 - n.col);
      if (rev <= 0) return;
      ctx.globalAlpha = f.alpha * rev;
      ctx.strokeStyle = n.col === 0 || n.col === 4 ? ink.accent : ink.a;
      ctx.lineWidth = 1.2;
      const sz = 10 + 4 * Math.sin(t * 1.4 + i);
      roundRect(ctx, x - sz, y - sz * 0.7, sz * 2, sz * 1.4, 4);
      ctx.stroke();
    });
  },
};

/* ── Mechanism: meshing gears over a technical grid; explodes and reassembles ── */
interface Gear {
  x: number;
  y: number;
  r: number;
  teeth: number;
  dir: number;
  ratio: number;
  off: number;
}
export const mechanism: Scene<{ gears: Gear[] }> = {
  setup(w, h) {
    const base = Math.min(w, h) * 0.2;
    const g: Gear[] = [];
    const add = (x: number, y: number, r: number, parent?: Gear, ang = 0) => {
      const teeth = Math.max(8, Math.round(r / 5));
      if (parent) {
        const d = parent.r + r + 2;
        x = parent.x + Math.cos(ang) * d;
        y = parent.y + Math.sin(ang) * d;
      }
      const gear: Gear = { x, y, r, teeth, dir: parent ? -parent.dir : 1, ratio: parent ? (parent.ratio * parent.r) / r : 1, off: parent ? Math.PI / teeth : 0 };
      g.push(gear);
      return gear;
    };
    const a = add(w * 0.66, h * 0.5, base);
    const b = add(0, 0, base * 0.55, a, -0.6);
    add(0, 0, base * 0.38, b, -1.6);
    const d = add(0, 0, base * 0.7, a, 2.3);
    add(0, 0, base * 0.32, d, 1.4);
    add(0, 0, base * 0.42, a, 0.9);
    return { gears: g };
  },
  draw(f, s) {
    const { ctx, t, ink, w, h } = f;
    // Technical grid with measurement ticks.
    ctx.globalAlpha = f.alpha * 0.8;
    ctx.strokeStyle = ink.c;
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 40) line(ctx, x, 0, x, h);
    for (let y = 0; y < h; y += 40) line(ctx, 0, y, w, y);
    // The service cycle: assembled most of the time; briefly exploded for inspection.
    const cyc = (t % 12) / 12;
    const ex = f.reduced ? 0 : Math.sin(clamp((cyc - 0.7) / 0.3) * Math.PI);
    // On the service page, scrolling opens the mechanism for inspection, then closes it.
    const explode = Math.max(ex, 1 - f.intro, f.tracked ? Math.sin(clamp((f.scroll - 0.2) / 0.6) * Math.PI) : 0);
    const cx = s.gears[0]!.x;
    const cy = s.gears[0]!.y;
    const spin = t * (0.5 + f.vel * 3);
    s.gears.forEach((g, i) => {
      const gx = g.x + (g.x - cx) * explode * 0.8 + (i ? 0 : 0);
      const gy = g.y + (g.y - cy) * explode * 0.8 - (i === 0 ? 0 : explode * 20);
      const rot = spin * g.dir * g.ratio + g.off;
      ctx.save();
      ctx.translate(gx, gy);
      ctx.rotate(rot);
      ctx.globalAlpha = f.alpha * (0.4 + 0.6 * f.intro);
      ctx.strokeStyle = i === 0 ? ink.a : i % 2 ? ink.b : ink.accent;
      ctx.lineWidth = i === 0 ? 1.4 : 1.1;
      ctx.beginPath();
      const tooth = Math.min(8, g.r * 0.16);
      for (let k = 0; k < g.teeth; k++) {
        const a0 = (k / g.teeth) * Math.PI * 2;
        const a1 = a0 + (Math.PI * 2) / g.teeth;
        const am = (a0 + a1) / 2;
        const pts: [number, number, number][] = [
          [a0, g.r, 0],
          [am - 0.25 * (a1 - a0), g.r, 0],
          [am - 0.12 * (a1 - a0), g.r + tooth, 0],
          [am + 0.12 * (a1 - a0), g.r + tooth, 0],
          [am + 0.25 * (a1 - a0), g.r, 0],
        ];
        pts.forEach(([a, r], j) => (k === 0 && j === 0 ? ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r) : ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r)));
      }
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, g.r * 0.28, 0, Math.PI * 2);
      ctx.stroke();
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2;
        line(ctx, Math.cos(a) * g.r * 0.28, Math.sin(a) * g.r * 0.28, Math.cos(a) * g.r * 0.8, Math.sin(a) * g.r * 0.8);
      }
      ctx.restore();
      // Callout line during inspection.
      if (explode > 0.2) {
        ctx.globalAlpha = f.alpha * explode * 0.7;
        ctx.strokeStyle = ink.b;
        ctx.setLineDash([3, 4]);
        line(ctx, gx + g.r, gy - g.r, gx + g.r + 30, gy - g.r - 24);
        ctx.setLineDash([]);
        dot(ctx, gx + g.r + 30, gy - g.r - 24, 2, ink.hot);
      }
    });
  },
};

/* ── Branches: a tangle that reorganises into a clear, branching structure ── */
interface Strand {
  tangle: [number, number][];
  clear: [number, number][];
}
export const branches: Scene<{ strands: Strand[] }> = {
  setup(w, h, seed) {
    const r = rng(seed + 41);
    const N = 18;
    const strands: Strand[] = [];
    const ox = w * 0.3;
    const oy = h * 0.5;
    for (let i = 0; i < N; i++) {
      // Clear: a tree — every strand starts at the root, splits at two decision points.
      const b1 = Math.floor(i / 6) - 1;
      const b2 = (Math.floor(i / 2) % 3) - 1;
      const b3 = (i % 2) * 2 - 1;
      const clear: [number, number][] = [];
      const tangle: [number, number][] = [];
      for (let k = 0; k <= 24; k++) {
        const u = k / 24;
        const x = ox + u * w * 0.62;
        const spread = easeInOut(clamp((u - 0.15) / 0.25)) * b1 * h * 0.26 + easeInOut(clamp((u - 0.5) / 0.2)) * b2 * h * 0.08 + easeInOut(clamp((u - 0.78) / 0.15)) * b3 * h * 0.025;
        clear.push([x, oy + spread]);
        tangle.push([ox + r() * w * 0.62, oy + (r() - 0.5) * h * 0.7]);
      }
      strands.push({ tangle, clear });
    }
    return { strands };
  },
  draw(f, s) {
    const { ctx, t, ink } = f;
    // Complexity → clarity: resolves on entrance, drifts back toward complexity when the
    // pointer is far away, and pulls clear where the pointer focuses.
    const cyc = (t % 16) / 16;
    const cycleClear = f.reduced ? 1 : 1 - easeInOut(clamp((cyc - 0.8) / 0.12)) + easeInOut(clamp((cyc - 0.93) / 0.07));
    // On the strategy page the tangle resolves as you read; elsewhere it resolves on entrance.
    const resolve = f.tracked && !f.reduced ? 0.25 * ease(f.intro) + 0.75 * ease(clamp(f.scroll * 1.7)) : ease(f.intro * 1.1 - 0.1) * Math.min(1, cycleClear);
    ctx.globalAlpha = f.alpha;
    s.strands.forEach((st, i) => {
      ctx.beginPath();
      st.clear.forEach(([cx, cy], k) => {
        const [tx, ty] = st.tangle[k]!;
        const wob = Math.sin(t * 0.8 + k * 0.6 + i) * 6 * (1 - resolve);
        const local = clamp(resolve * 1.4 - (k / 24) * 0.4);
        const x = tx + (cx - tx) * local;
        const y = ty + (cy - ty) * local + wob;
        if (k === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.strokeStyle = i % 6 === 0 ? ink.accent : i % 3 === 0 ? ink.a : ink.b;
      ctx.lineWidth = i % 6 === 0 ? 1.5 : 1;
      ctx.globalAlpha = f.alpha * (0.4 + resolve * 0.5);
      ctx.stroke();
    });
    // Decision points on the clear structure, lit as each is reached.
    ctx.globalAlpha = f.alpha * resolve;
    const st = s.strands;
    for (const k of [6, 13, 20]) {
      const seen = new Set<string>();
      for (const s2 of st) {
        const [x, y] = s2.clear[k]!;
        const key = `${Math.round(y / 4)}`;
        if (seen.has(key)) continue;
        seen.add(key);
        dot(ctx, x, y, 3, ink.hot);
      }
    }
    const [rx, ry] = st[0]!.clear[0]!;
    dot(ctx, rx, ry, 5, ink.accent);
  },
};
