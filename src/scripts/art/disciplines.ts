/**
 * "Four disciplines" artwork: one set of 24 metal-fine strands that reorganises itself
 * through four states as the visitor reads.
 *
 *   Build  — a twisting tower rising from a site grid; it assembles line by line
 *   Grow   — concentric rings rippling outwards, with branching trajectories
 *   Manage — an interconnected network (icosahedral), with signals running between nodes
 *   Advise — concentric orbits in one plane and a fan of rays: a direction chosen
 *
 * Every state has the same number of strands and points, so moving between them is a
 * continuous blend (staggered per strand, with a slight swirl) rather than a cut.
 *
 * Rendering is Canvas 2D with a small perspective projection — no second WebGL context.
 * Points near the cursor are pushed aside on springs. Draws only while on screen and in a
 * visible tab; with reduced motion it renders still frames on demand.
 */

export const STATES = ['build', 'grow', 'manage', 'advise'] as const;
export type StateName = (typeof STATES)[number];

const STR = 24;
const PTS = 64;
const N = STR * PTS;
type Shape = Float32Array;

function shape(fill: (s: number, i: number, t: number, out: number[]) => void): Shape {
  const out = new Float32Array(N * 3);
  const v = [0, 0, 0];
  for (let s = 0; s < STR; s++) {
    for (let i = 0; i < PTS; i++) {
      fill(s, i, i / (PTS - 1), v);
      out.set(v, (s * PTS + i) * 3);
    }
  }
  return out;
}

/* Build — ten floors twisting as they rise, four columns following the twist, and a site grid. */
const FLOOR_Y = (k: number) => -0.78 + k * 0.17;
const FLOOR_S = (k: number) => 0.56 - k * 0.022;
const FLOOR_R = (k: number) => 0.15 + k * 0.085;
function squarePoint(size: number, rot: number, u: number, out: number[], y: number) {
  const side = Math.min(3, Math.floor(u * 4));
  const t = u * 4 - side;
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  const a = corners[side]!;
  const b = corners[(side + 1) % 4]!;
  const x = (a[0]! + (b[0]! - a[0]!) * t) * size;
  const z = (a[1]! + (b[1]! - a[1]!) * t) * size;
  out[0] = x * Math.cos(rot) - z * Math.sin(rot);
  out[1] = y;
  out[2] = x * Math.sin(rot) + z * Math.cos(rot);
}
const build = shape((s, _i, t, o) => {
  if (s < 10) return squarePoint(FLOOR_S(s), FLOOR_R(s), t, o, FLOOR_Y(s));
  if (s < 14) {
    const k = t * 9;
    const u = (s - 10) / 4;
    return squarePoint(FLOOR_S(k), FLOOR_R(k), u, o, FLOOR_Y(k));
  }
  const j = s - 14;
  const across = j < 5;
  const lane = -1 + (j % 5) * 0.5;
  const along = -1.1 + t * 2.2;
  o[0] = across ? along : lane;
  o[1] = -0.92;
  o[2] = across ? lane : along;
});

/* Grow — twelve ripples and twelve rising, curling trajectories. */
const grow = shape((s, _i, t, o) => {
  if (s < 12) {
    const r = 0.16 + s * 0.075;
    const a = t * Math.PI * 2;
    o[0] = Math.cos(a) * r;
    o[1] = -0.35;
    o[2] = Math.sin(a) * r;
    return;
  }
  const k = s - 12;
  const th = (k / 12) * Math.PI * 2 + t * 0.9;
  const r = 0.08 + t * 0.95;
  o[0] = Math.cos(th) * r;
  o[1] = -0.35 + Math.pow(t, 1.5) * 1.2 * (0.7 + (k % 3) * 0.15);
  o[2] = Math.sin(th) * r;
});

/* Manage — the 30 edges of an icosahedron (24 drawn) as great-circle arcs between 12 nodes. */
const PHI = (1 + Math.sqrt(5)) / 2;
const ICO = [
  [-1, PHI, 0], [1, PHI, 0], [-1, -PHI, 0], [1, -PHI, 0],
  [0, -1, PHI], [0, 1, PHI], [0, -1, -PHI], [0, 1, -PHI],
  [PHI, 0, -1], [PHI, 0, 1], [-PHI, 0, -1], [-PHI, 0, 1],
].map((p) => {
  const l = Math.hypot(p[0]!, p[1]!, p[2]!);
  return p.map((c) => (c / l) * 0.82);
});
const EDGES: [number, number][] = [];
for (let a = 0; a < 12; a++) {
  for (let b = a + 1; b < 12; b++) {
    const d = Math.hypot(ICO[a]![0]! - ICO[b]![0]!, ICO[a]![1]! - ICO[b]![1]!, ICO[a]![2]! - ICO[b]![2]!);
    if (d < 0.9) EDGES.push([a, b]);
  }
}
const manage = shape((s, _i, t, o) => {
  const [a, b] = EDGES[s % EDGES.length]!;
  const A = ICO[a]!;
  const B = ICO[b]!;
  // Spherical interpolation keeps each connection on the sphere's surface.
  const dot = (A[0]! * B[0]! + A[1]! * B[1]! + A[2]! * B[2]!) / (0.82 * 0.82);
  const om = Math.acos(Math.min(1, Math.max(-1, dot)));
  const sa = Math.sin((1 - t) * om) / Math.sin(om);
  const sb = Math.sin(t * om) / Math.sin(om);
  for (let c = 0; c < 3; c++) o[c] = A[c]! * sa + B[c]! * sb;
});
export const MANAGE_NODES = ICO;

/* Advise — orbits in one tilted plane, and a fan of rays pointing the way. */
const TILT = -0.42;
const advise = shape((s, _i, t, o) => {
  if (s < 16) {
    const r = 0.12 + s * 0.058;
    const a = t * Math.PI * 2;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    o[0] = x;
    o[1] = z * Math.sin(TILT);
    o[2] = z * Math.cos(TILT);
    return;
  }
  const k = s - 16;
  const spread = (k - 3.5) * 0.07;
  const len = 0.25 + t * (0.95 - Math.abs(k - 3.5) * 0.06);
  o[0] = Math.cos(spread + 0.5) * len;
  o[1] = Math.sin(spread + 0.5) * len * 0.75 + 0.02;
  o[2] = -Math.sin(spread) * len * 0.3;
});

const SHAPES: Record<StateName, Shape> = { build, grow, manage, advise };

export interface ArtOptions {
  canvas: HTMLCanvasElement;
  /** Continuous state position: 0 = build … 3 = advise. Fractions blend. */
  getState: () => number;
  /** 0..1 — how far the artwork has assembled on arrival. */
  getAssembly?: () => number;
  /** Scroll-linked turn, in radians. */
  getTurn?: () => number;
  reduced?: boolean;
}

interface Ink {
  strands: string[];
  accent: string;
  node: string;
}

function readInk(el: HTMLElement): Ink {
  const cs = getComputedStyle(el);
  const v = (name: string) => cs.getPropertyValue(name).trim();
  return { strands: [v('--art-a'), v('--art-b'), v('--art-c')], accent: v('--art-accent'), node: v('--art-node') };
}

export function createDisciplineArt({ canvas, getState, getAssembly = () => 1, getTurn = () => 0, reduced = false }: ArtOptions) {
  const ctx = canvas.getContext('2d')!;
  let w = 0;
  let h = 0;
  let dpr = 1;
  let ink = readInk(canvas);

  const off = new Float32Array(N * 2);
  const vel = new Float32Array(N * 2);
  const screen = new Float32Array(N * 3);

  const pointer = { x: -9999, y: -9999, active: false };
  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    pointer.x = (e.clientX - r.left) * dpr;
    pointer.y = (e.clientY - r.top) * dpr;
    pointer.active = true;
    kick();
  };
  const onLeave = () => {
    pointer.active = false;
  };
  window.addEventListener('pointermove', onMove, { passive: true });
  canvas.addEventListener('pointerleave', onLeave);

  const resize = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth * dpr;
    h = canvas.clientHeight * dpr;
    canvas.width = w;
    canvas.height = h;
    kick();
  };
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  let time = 0;
  let last = performance.now();
  let raf = 0;
  let visible = false;
  const io = new IntersectionObserver(([e]) => {
    visible = Boolean(e?.isIntersecting);
    if (visible) kick();
  });
  io.observe(canvas);

  function kick() {
    if (!raf && visible && !document.hidden) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  }

  const smooth = (x: number) => x * x * x * (x * (x * 6 - 15) + 10);

  function frame(now: number) {
    raf = 0;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (!reduced) time += dt;

    const st = Math.min(STATES.length - 1, Math.max(0, getState()));
    const base = Math.floor(Math.min(st, STATES.length - 1.0001));
    const frac = st - base;
    const A = SHAPES[STATES[base]!];
    const B = SHAPES[STATES[Math.min(base + 1, STATES.length - 1)]!];
    const assembly = Math.min(1, Math.max(0, getAssembly()));

    // Camera: a slow idle orbit plus a scroll-linked turn.
    const yaw = (reduced ? 0.6 : 0.6 + time * 0.12) + getTurn();
    const pitch = -0.36;
    const cy = Math.cos(yaw);
    const sy = Math.sin(yaw);
    const cp = Math.cos(pitch);
    const sp = Math.sin(pitch);
    const scale = Math.min(w, h) * 0.42;
    const focal = 3.2;

    for (let s = 0; s < STR; s++) {
      // Each strand moves on its own slightly delayed curve, so the change ripples.
      const local = Math.min(1, Math.max(0, frac * 1.5 - (s / STR) * 0.5));
      const m = smooth(local);
      const swirl = Math.sin(m * Math.PI) * 0.6;
      const cw = Math.cos(swirl);
      const sw = Math.sin(swirl);
      for (let i = 0; i < PTS; i++) {
        const k = (s * PTS + i) * 3;
        let x = A[k]! + (B[k]! - A[k]!) * m;
        let y = A[k + 1]! + (B[k + 1]! - A[k + 1]!) * m;
        let z = A[k + 2]! + (B[k + 2]! - A[k + 2]!) * m;
        // swirl around the vertical axis mid-transition
        const sx = x * cw - z * sw;
        z = x * sw + z * cw;
        x = sx;
        // state-specific life
        const growW = (base === 1 ? 1 - m : base === 0 ? m : 0) * (s < 12 ? 1 : 0);
        if (growW > 0) y += Math.sin(Math.hypot(x, z) * 11 - time * 2.2) * 0.035 * growW;
        // project
        const rx = x * cy - z * sy;
        const rz = x * sy + z * cy;
        const ry = y * cp - rz * sp;
        const rz2 = y * sp + rz * cp;
        const persp = focal / (focal - rz2);
        const j = (s * PTS + i) * 3;
        screen[j] = w / 2 + rx * scale * persp;
        screen[j + 1] = h / 2 - ry * scale * persp;
        screen[j + 2] = rz2;
      }
    }

    // Cursor springs, in screen space.
    let moving = false;
    if (!reduced) {
      const R = 110 * dpr;
      for (let p = 0; p < N; p++) {
        const sx = screen[p * 3]!;
        const sy2 = screen[p * 3 + 1]!;
        let fx = 0;
        let fy = 0;
        if (pointer.active) {
          const dx = sx + off[p * 2]! - pointer.x;
          const dy = sy2 + off[p * 2 + 1]! - pointer.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < R * R) {
            const d = Math.sqrt(d2) || 1;
            const f = (1 - d / R) * 1.6;
            fx = (dx / d) * f;
            fy = (dy / d) * f;
          }
        }
        const vx = (vel[p * 2]! + fx - off[p * 2]! * 0.06) * 0.86;
        const vy = (vel[p * 2 + 1]! + fy - off[p * 2 + 1]! * 0.06) * 0.86;
        vel[p * 2] = vx;
        vel[p * 2 + 1] = vy;
        off[p * 2] = off[p * 2]! + vx;
        off[p * 2 + 1] = off[p * 2 + 1]! + vy;
        if (Math.abs(vx) + Math.abs(vy) > 0.02) moving = true;
      }
    }

    // Draw
    ctx.clearRect(0, 0, w, h);
    ctx.lineWidth = 1.1 * dpr;
    ctx.lineJoin = 'round';
    for (let s = 0; s < STR; s++) {
      const draw = Math.min(1, Math.max(0, assembly * 1.7 - (s / STR) * 0.7));
      if (draw <= 0) continue;
      const count = Math.max(2, Math.round(PTS * draw));
      let depth = 0;
      ctx.beginPath();
      for (let i = 0; i < count; i++) {
        const p = s * PTS + i;
        const x = screen[p * 3]! + off[p * 2]!;
        const y = screen[p * 3 + 1]! + off[p * 2 + 1]!;
        depth += screen[p * 3 + 2]!;
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      depth /= count;
      const accentStrand = s % 6 === 2;
      ctx.strokeStyle = accentStrand ? ink.accent : ink.strands[s % 3]!;
      ctx.globalAlpha = Math.min(1, Math.max(0.12, 0.55 + depth * 0.45));
      ctx.stroke();
    }

    // Signals: light travelling along the strands (and nodes, in the network state).
    if (assembly > 0.95) {
      ctx.fillStyle = ink.accent;
      for (let s = 0; s < STR; s += 2) {
        const head = ((time * (0.12 + (s % 5) * 0.03) + s * 0.37) % 1) * (PTS - 1);
        const p = s * PTS + Math.floor(head);
        ctx.globalAlpha = 0.9;
        ctx.beginPath();
        ctx.arc(screen[p * 3]! + off[p * 2]!, screen[p * 3 + 1]! + off[p * 2 + 1]!, 1.8 * dpr, 0, Math.PI * 2);
        ctx.fill();
      }
      const nodeW = base === 2 ? 1 - smooth(Math.min(1, frac * 1.5)) : base === 1 ? smooth(Math.min(1, Math.max(0, frac * 1.5 - 0.5))) : 0;
      if (nodeW > 0.01) {
        ctx.fillStyle = ink.node;
        for (let s = 0; s < STR; s++) {
          for (const i of [0, PTS - 1]) {
            const p = s * PTS + i;
            ctx.globalAlpha = nodeW * 0.9;
            ctx.beginPath();
            ctx.arc(screen[p * 3]! + off[p * 2]!, screen[p * 3 + 1]! + off[p * 2 + 1]!, 2.6 * dpr, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
    }
    ctx.globalAlpha = 1;

    if (!reduced || moving) raf = visible && !document.hidden ? requestAnimationFrame(frame) : 0;
  }

  const onVis = () => kick();
  document.addEventListener('visibilitychange', onVis);
  resize();

  return {
    /** Re-render on demand (reduced motion) and pick up theme colour changes. */
    refresh() {
      ink = readInk(canvas);
      kick();
    },
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      window.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerleave', onLeave);
      document.removeEventListener('visibilitychange', onVis);
    },
  };
}
