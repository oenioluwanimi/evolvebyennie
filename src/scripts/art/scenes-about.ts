/**
 * Principles (About, "Our philosophy"): one continuous line of points that morphs between five
 * forms, one for each principle the studio works by. Set art.set('lens', 0..4).
 *   0 creative intelligence   — a generative figure whose geometry keeps rewriting itself
 *   1 human understanding     — two organic forms, drawn towards each other by fine threads
 *   2 technological curiosity — a living network: nodes, circuit-like paths, travelling signals
 *   3 strategic thinking      — scattered fragments that reorganise into a purposeful structure
 *   4 continuous evolution    — the line closes into a chrysalis, then opens as a butterfly
 *
 * The morph between forms is the same spring "travelling wave" as before; some forms are
 * alive (their targets move with time) so each principle keeps behaving like itself.
 */
import type { Scene } from './host';
import { clamp, dot, easeInOut, rng } from './kit';

const N = 720;
type P = [number, number];

/* ── Fixed geometry, computed once ── */

/** Human understanding: two breathing organic loops; half the points each. */
const organic = (i: number, t: number): P => {
  const half = N / 2;
  const left = i < half;
  const u = ((left ? i : i - half) / half) * Math.PI * 2;
  const phase = left ? 0 : Math.PI;
  const r = 0.4 + Math.sin(u * 3 + t * 0.7 + phase) * 0.035 + Math.sin(u * 5 - t * 0.5) * 0.02;
  // The two forms lean in, then ease back: a quiet, continuous conversation.
  const lean = 0.5 - Math.sin(t * 0.6) * 0.05;
  const cx = left ? -lean : lean;
  return [cx + Math.cos(u) * r * 0.92, Math.sin(u) * r];
};

/** Technological curiosity: a graph of nodes and a route that runs along its edges. */
function network() {
  const r = rng(7);
  const nodes: P[] = [];
  const cols = 5;
  const rows = 4;
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++)
      nodes.push([((x + (y % 2) * 0.5) / (cols - 0.5)) * 1.7 - 0.85 + (r() - 0.5) * 0.12, (y / (rows - 1)) * 1.3 - 0.65 + (r() - 0.5) * 0.12]);
  // Edges: each node to its right neighbour and the two below it.
  const edges: [number, number][] = [];
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) {
      const k = y * cols + x;
      if (x < cols - 1) edges.push([k, k + 1]);
      if (y < rows - 1) {
        edges.push([k, k + cols]);
        const diag = y % 2 ? x + 1 : x - 1;
        if (diag >= 0 && diag < cols) edges.push([k, (y + 1) * cols + diag]);
      }
    }
  // One route through every edge in turn (a jump between edges reads as a circuit trace).
  const route: number[] = [];
  edges.forEach(([a, b]) => route.push(a, b));
  return { nodes, edges, route };
}
const NET = network();

/** Points along the network's route; nodes drift slowly so the system is never static. */
const networkAt = (i: number, t: number): P => {
  const segs = NET.route.length - 1;
  const u = (i / (N - 1)) * segs;
  const k = Math.min(segs - 1, Math.floor(u));
  const f = u - k;
  const a = nodeAt(NET.route[k]!, t);
  const b = nodeAt(NET.route[k + 1]!, t);
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
};
const nodeAt = (n: number, t: number): P => {
  const p = NET.nodes[n]!;
  return [(p[0] + Math.sin(t * 0.5 + n * 1.7) * 0.03) * 0.78, (p[1] + Math.cos(t * 0.4 + n * 2.3) * 0.03) * 0.78];
};

/** Strategic thinking: where each fragment starts (scattered) and where it belongs (ordered). */
function strategy() {
  const r = rng(19);
  const scatter: P[] = [];
  const order: P[] = [];
  // Five ascending columns that resolve into one rising direction.
  const cols = 5;
  const per = N / cols;
  for (let i = 0; i < N; i++) {
    scatter.push([(r() - 0.5) * 1.9, (r() - 0.5) * 1.4]);
    const c = Math.floor(i / per);
    const v = (i % per) / per;
    const height = 0.32 + c * 0.22;
    const x = -0.72 + c * 0.36;
    // Each column is drawn as its outline: up one side, across, down the other.
    const wcol = 0.12;
    const top = 0.62 - height;
    let p: P;
    if (v < 0.42) p = [x - wcol / 2, 0.62 - (v / 0.42) * height];
    else if (v < 0.58) p = [x - wcol / 2 + ((v - 0.42) / 0.16) * wcol, top];
    else p = [x + wcol / 2, top + ((v - 0.58) / 0.42) * height];
    order.push(p);
  }
  return { scatter, order };
}
const STRAT = strategy();

/** Continuous evolution: the butterfly curve (Temple Fay), with wings that beat. */
const BODY_Y = 0.22;
const butterfly = (i: number, t: number, open: number): P => {
  const th = (i / N) * Math.PI * 12;
  const r = Math.exp(Math.sin(th)) - 2 * Math.cos(4 * th) + Math.pow(Math.sin((2 * th - Math.PI) / 24), 5);
  // The curve is mirror-symmetric across one axis: turn it so that axis is the body, upright,
  // with the larger wings above.
  const span = Math.cos(th) * r;
  const up = Math.sin(th) * r;
  // Wings beat by folding towards the body; "open" lets them unfurl from the chrysalis.
  const beat = 0.72 + Math.cos(t * 2.2) * 0.22;
  const fold = (0.12 + 0.88 * open) * beat;
  return [span * 0.2 * fold, BODY_Y - up * 0.2];
};
/** The chrysalis: silk wound around a slender spindle, turning slowly, seen slightly from above. */
const chrysalis = (i: number, t: number): P => {
  const v = i / N;
  const a = v * Math.PI * 22 + t * 0.6;
  const w = Math.pow(Math.sin(v * Math.PI), 0.8) * (0.15 + 0.03 * Math.sin(v * 9));
  const y = BODY_Y - 0.5 + v * 1.0 + Math.sin(a) * w * 0.32;
  return [Math.cos(a) * w, y];
};

/** Creative intelligence: a hypotrochoid whose ratios drift, so the figure never repeats. */
const generative = (i: number, t: number): P => {
  const a = (i / N) * Math.PI * 2 * 7;
  const R = 1;
  const rr = 0.38 + Math.sin(t * 0.13) * 0.06;
  const d = 0.55 + Math.sin(t * 0.21 + 1) * 0.2;
  const x = (R - rr) * Math.cos(a) + d * Math.cos(((R - rr) / rr) * a);
  const y = (R - rr) * Math.sin(a) - d * Math.sin(((R - rr) / rr) * a);
  const rot = t * 0.08;
  const s = 0.46;
  return [(x * Math.cos(rot) - y * Math.sin(rot)) * s, (x * Math.sin(rot) + y * Math.cos(rot)) * s];
};

type State = { cur: P[]; vel: P[]; lens: number; since: number };

export const lenses: Scene<State> = {
  setup() {
    const cur = Array.from({ length: N }, (_, i) => generative(i, 0));
    return { cur, vel: cur.map(() => [0, 0] as P), lens: 0, since: 0 };
  },
  draw(f, s) {
    const { ctx, t, ink, w, h } = f;
    const lens = Math.round(clamp(f.p.lens ?? 0, 0, 4));
    if (lens !== s.lens) {
      s.lens = lens;
      s.since = t;
    }
    // Time spent in this principle (reduced motion: straight to the resolved form).
    const age = f.reduced ? 99 : t - s.since;
    const assemble = easeInOut(clamp((age - 0.5) / 2.2));
    const open = easeInOut(clamp((age - 1.1) / 1.6));
    const settled = clamp((age - 2.4) / 1.5);
    const target = (i: number): P => {
      switch (lens) {
        case 0:
          return generative(i, t);
        case 1:
          return organic(i, t);
        case 2:
          return networkAt(i, t);
        case 3: {
          const a = STRAT.scatter[i]!;
          const b = STRAT.order[i]!;
          const drift = (1 - assemble) * 0.04;
          return [a[0] + (b[0] - a[0]) * assemble + Math.sin(t + i) * drift, a[1] + (b[1] - a[1]) * assemble + Math.cos(t * 0.8 + i) * drift];
        }
        default: {
          const c = chrysalis(i, t);
          const b = butterfly(i, t, open);
          return [c[0] + (b[0] - c[0]) * open, c[1] + (b[1] - c[1]) * open];
        }
      }
    };
    for (let i = 0; i < N; i++) {
      const p = s.cur[i]!;
      const v = s.vel[i]!;
      const tg = target(i);
      // Stiffness varies along the line, so each change travels like a wave; once the form has
      // arrived it tightens, so living forms (wings, drifting nodes) track without lagging.
      const k = f.reduced ? 1 : 0.07 + 0.045 * Math.sin((i / N) * Math.PI * 2 + t * 0.5) + settled * 0.3;
      v[0] = (v[0] + (tg[0] - p[0]) * k) * (f.reduced ? 0 : 0.74);
      v[1] = (v[1] + (tg[1] - p[1]) * k) * (f.reduced ? 0 : 0.74);
      p[0] += f.reduced ? tg[0] - p[0] : v[0];
      p[1] += f.reduced ? tg[1] - p[1] : v[1];
    }
    const cx = w * 0.5;
    const cy = h * 0.5;
    const S = Math.min(w, h) * 0.4;
    const breathe = 1 + Math.sin(t * 0.8) * 0.015;
    const X = (p: P) => cx + p[0] * S * breathe + (f.px - 0.5) * 20 * f.pin;
    const Y = (p: P) => cy + p[1] * S * breathe + (f.py - 0.5) * 20 * f.pin;
    const base = f.alpha * f.intro;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    const path = (from: number, to: number, close = false) => {
      ctx.beginPath();
      for (let i = from; i < to; i++) (i > from ? ctx.lineTo : ctx.moveTo).call(ctx, X(s.cur[i]!), Y(s.cur[i]!));
      if (close) ctx.closePath();
      ctx.stroke();
    };

    if (lens === 0) {
      // A generative figure: the line itself, plus a faint echo of where it was a moment ago.
      ctx.globalAlpha = base * 0.9;
      ctx.strokeStyle = ink.a;
      ctx.lineWidth = 1;
      path(0, N, true);
      ctx.globalAlpha = base * 0.5;
      for (let i = 0; i < N; i += 36) dot(ctx, X(s.cur[i]!), Y(s.cur[i]!), 1.8, ink.accent);
    } else if (lens === 1) {
      // Two forms, and the threads between them: the closer points speak most clearly.
      const half = N / 2;
      ctx.globalAlpha = base * 0.9;
      ctx.strokeStyle = ink.a;
      ctx.lineWidth = 1.2;
      path(0, half, true);
      path(half, N, true);
      ctx.strokeStyle = ink.accent;
      ctx.lineWidth = 0.8;
      for (let k = 0; k < 18; k++) {
        const a = Math.round((k / 18) * half);
        const b = half + ((Math.round(half / 2) - a + half) % half);
        const pa = s.cur[a]!;
        const pb = s.cur[b]!;
        const near = clamp(1 - Math.abs(pa[0] - pb[0]) / 1.4);
        ctx.globalAlpha = base * (0.12 + 0.55 * near * (0.6 + 0.4 * Math.sin(t * 1.3 + k)));
        ctx.beginPath();
        ctx.moveTo(X(pa), Y(pa));
        ctx.quadraticCurveTo(cx + (f.px - 0.5) * 20 * f.pin, (Y(pa) + Y(pb)) / 2, X(pb), Y(pb));
        ctx.stroke();
      }
    } else if (lens === 2) {
      // The network: faint structure, bright nodes, and signals travelling the paths.
      // While the line is still travelling into place it is drawn as itself; once arrived, the
      // edges are drawn crisply from node to node.
      ctx.strokeStyle = ink.a;
      ctx.lineWidth = 1;
      if (settled < 1) {
        ctx.globalAlpha = base * 0.7 * (1 - settled);
        path(0, N);
      }
      ctx.globalAlpha = base * 0.55 * settled;
      ctx.beginPath();
      NET.edges.forEach(([a, b]) => {
        const pa = nodeAt(a, t);
        const pb = nodeAt(b, t);
        ctx.moveTo(X(pa), Y(pa));
        ctx.lineTo(X(pb), Y(pb));
      });
      ctx.stroke();
      NET.nodes.forEach((_, n) => {
        const p = nodeAt(n, t);
        const lit = 0.5 + 0.5 * Math.sin(t * 1.6 + n * 0.9);
        ctx.globalAlpha = base * (0.5 + 0.5 * lit);
        dot(ctx, X(p), Y(p), 2.2 + lit * 1.4, lit > 0.8 ? ink.hot : ink.accent);
      });
      for (let k = 0; k < 4; k++) {
        const m = Math.floor(((t * 0.12 + k / 4) % 1) * (N - 1));
        ctx.globalAlpha = base;
        dot(ctx, X(s.cur[m]!), Y(s.cur[m]!), 2.6, ink.hot);
      }
    } else if (lens === 3) {
      // Fragments: short strokes that turn to face their place as the structure resolves.
      ctx.strokeStyle = ink.a;
      ctx.lineWidth = 1.2;
      ctx.globalAlpha = base * 0.9;
      // Neighbours that are close are joined; distant ones are drawn as a short stroke pointing
      // towards each other, so the scatter reads as separate pieces that find their place.
      ctx.beginPath();
      for (let i = 0; i < N - 1; i++) {
        // Break the line between columns, so each column stands on its own.
        if (Math.floor(i / (N / 5)) !== Math.floor((i + 1) / (N / 5))) continue;
        const a = s.cur[i]!;
        const b = s.cur[i + 1]!;
        const ax = X(a);
        const ay = Y(a);
        const dx = X(b) - ax;
        const dy = Y(b) - ay;
        const len = Math.hypot(dx, dy);
        const max = 9;
        ctx.moveTo(ax, ay);
        if (len <= max) ctx.lineTo(ax + dx, ay + dy);
        else if (i % 3 === 0) ctx.lineTo(ax + (dx / len) * max, ay + (dy / len) * max);
      }
      ctx.stroke();
      // Once resolved, the direction the structure serves: a rising line over its tops.
      if (assemble > 0.88) {
        const g = (assemble - 0.88) / 0.12;
        ctx.globalAlpha = base * g;
        ctx.strokeStyle = ink.accent;
        ctx.lineWidth = 1.6;
        const tops = [0, 1, 2, 3, 4].map((c) => STRAT.order[Math.floor((c + 0.5) * (N / 5))]!);
        ctx.beginPath();
        tops.forEach((p, k) => (k ? ctx.lineTo : ctx.moveTo).call(ctx, X(p), Y(p) - 14));
        ctx.stroke();
        const e = tops[4]!;
        ctx.beginPath();
        ctx.moveTo(X(e) - 12, Y(e) - 16);
        ctx.lineTo(X(e) + 2, Y(e) - 20);
        ctx.lineTo(X(e) - 4, Y(e) - 6);
        ctx.stroke();
      }
    } else {
      // Metamorphosis: the chrysalis turns, then opens into wings; the body is drawn in accent.
      ctx.globalAlpha = base * 0.9;
      ctx.strokeStyle = ink.a;
      ctx.lineWidth = 1;
      path(0, N);
      if (open > 0.3) {
        const g = (open - 0.3) / 0.7;
        // The body sits where the curve's wings meet (its origin).
        ctx.globalAlpha = base * g;
        ctx.strokeStyle = ink.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(X([0, BODY_Y - 0.14]), Y([0, BODY_Y - 0.14]));
        ctx.lineTo(X([0, BODY_Y + 0.1]), Y([0, BODY_Y + 0.1]));
        ctx.stroke();
      }
    }

    // A bright mote travels the line: the eye that follows the idea.
    if (lens !== 2) {
      const m = Math.floor((t * 60) % N);
      ctx.globalAlpha = base;
      dot(ctx, X(s.cur[m]!), Y(s.cur[m]!), 3.2, ink.hot);
    }
  },
};
