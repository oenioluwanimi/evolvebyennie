/**
 * Scenes for making and reaching: Website Development (architecture), SEO (waves),
 * Branding (ink) and Social & Marketing (gallery).
 */
import type { Scene } from './host';
import { clamp, dot, ease, easeInOut, line, noise, perimeter, rng, roundRect, serif, streak } from './kit';

/* ── Architecture: browser interfaces assembled from fast lines, exploded into layers ── */
interface Seg {
  a: [number, number];
  b: [number, number];
  layer: number;
  delay: number;
  from: [number, number];
}
function interfaceSegments(x: number, y: number, w: number, h: number, layer: number, r: () => number): Seg[] {
  const segs: Seg[] = [];
  const add = (x1: number, y1: number, x2: number, y2: number) => {
    const ang = r() * Math.PI * 2;
    segs.push({ a: [x1, y1], b: [x2, y2], layer, delay: r() * 0.55, from: [Math.cos(ang) * 900, Math.sin(ang) * 520] });
  };
  const rect = (rx: number, ry: number, rw: number, rh: number) => {
    add(rx, ry, rx + rw, ry);
    add(rx + rw, ry, rx + rw, ry + rh);
    add(rx + rw, ry + rh, rx, ry + rh);
    add(rx, ry + rh, rx, ry);
  };
  rect(x, y, w, h); // window
  add(x, y + h * 0.08, x + w, y + h * 0.08); // chrome bar
  if (layer === 0) {
    rect(x + w * 0.06, y + h * 0.16, w * 0.5, h * 0.06); // headline
    rect(x + w * 0.06, y + h * 0.26, w * 0.34, h * 0.03);
    rect(x + w * 0.6, y + h * 0.16, w * 0.34, h * 0.4); // hero image
    for (let i = 0; i < 3; i++) rect(x + w * (0.06 + i * 0.3), y + h * 0.64, w * 0.26, h * 0.28); // cards
  } else if (layer === 1) {
    for (let i = 0; i < 5; i++) add(x + w * 0.08, y + h * (0.2 + i * 0.13), x + w * (0.5 + (i % 2) * 0.3), y + h * (0.2 + i * 0.13));
    rect(x + w * 0.62, y + h * 0.18, w * 0.3, h * 0.3);
  } else {
    for (let i = 0; i < 4; i++) rect(x + w * 0.1, y + h * (0.16 + i * 0.2), w * 0.8, h * 0.14);
  }
  return segs;
}
export const architecture: Scene<{ segs: Seg[]; frames: number[][] }> = {
  setup(w, h, seed) {
    const r = rng(seed);
    const s = Math.min(w * 0.85, h * 1.3);
    const cx = w * 0.66;
    const cy = h * 0.5;
    const frames = [
      [cx - s * 0.36, cy - s * 0.22, s * 0.62, s * 0.4],
      [cx - s * 0.24, cy - s * 0.12, s * 0.5, s * 0.34],
      [cx + s * 0.18, cy - s * 0.04, s * 0.17, s * 0.32], // the phone
    ];
    return { frames, segs: frames.flatMap(([x, y, fw, fh], i) => interfaceSegments(x!, y!, fw!, fh!, i, r)) };
  },
  draw(f, s) {
    const { ctx, t, ink } = f;
    // Assembly, with a periodic "rebuild": lines scatter at speed and snap back.
    const cyc = (t % 11) / 11;
    const rebuild = cyc > 0.82 ? Math.sin(((cyc - 0.82) / 0.18) * Math.PI) : 0;
    const assembly = f.intro * (1 - rebuild * 0.9);
    // Scrolling through a service page pulls the interface apart into its layers.
    const explode = 26 + f.pin * 36 + f.vel * 60 + f.scroll * 150;
    const lx = (f.px - 0.5) * 2;
    const ly = (f.py - 0.5) * 2;
    ctx.globalAlpha = f.alpha;
    for (const g of s.segs) {
      const p = ease((assembly - g.delay) / 0.45);
      const ox = (g.layer - 1) * explode * (0.8 + lx * 0.6) + g.from[0] * (1 - p);
      const oy = (g.layer - 1) * -explode * (0.5 + ly * 0.4) + g.from[1] * (1 - p);
      const x1 = g.a[0] + ox;
      const y1 = g.a[1] + oy;
      const x2 = g.b[0] + ox;
      const y2 = g.b[1] + oy;
      if (p < 0.98) {
        // Still travelling: a streak points back along its flight.
        const k = 0.12 * (1 - p);
        streak(ctx, x2, y2, x2 - g.from[0] * k, y2 - g.from[1] * k, ink.hot, 1);
      }
      ctx.strokeStyle = g.layer === 2 ? ink.accent : g.layer === 1 ? ink.b : ink.a;
      ctx.globalAlpha = f.alpha * (0.25 + p * 0.75) * (g.layer === 1 ? 0.7 : 1);
      ctx.lineWidth = g.layer === 0 ? 1.2 : 1;
      line(ctx, x1, y1, x2, y2);
    }
    // Light running around each window.
    ctx.globalAlpha = f.alpha * f.intro;
    s.frames.forEach(([x, y, fw, fh], i) => {
      const ox = (i - 1) * explode * (0.8 + lx * 0.6);
      const oy = (i - 1) * -explode * (0.5 + ly * 0.4);
      const [hx, hy] = perimeter(x! + ox, y! + oy, fw!, fh!, t * (0.06 + i * 0.02) + i * 0.3);
      dot(ctx, hx, hy, 2, ink.hot);
    });
    // A blueprint grid beneath.
    ctx.globalAlpha = f.alpha * 0.5;
    ctx.strokeStyle = ink.c;
    ctx.lineWidth = 1;
    const step = 48;
    for (let x = (t * 6) % step; x < f.w; x += step) line(ctx, x, f.h * 0.86, x - 40, f.h);
    line(ctx, 0, f.h * 0.86, f.w, f.h * 0.86);
  },
};

/* ── Waves: search waves expanding, discovering and connecting points ── */
export const waves: Scene<{ nodes: { x: number; y: number; lit: number; r: number }[] }> = {
  setup(w, h, seed) {
    const r = rng(seed + 3);
    return { nodes: Array.from({ length: 70 }, () => ({ x: r() * w, y: r() * h, lit: 0, r: 0.8 + r() * 1.8 })) };
  },
  draw(f, s) {
    const { ctx, t, ink, w, h } = f;
    const cx = w * (0.58 - f.scroll * 0.18 + (f.px - 0.5) * 0.25 * f.pin);
    const cy = h * (0.5 + (f.py - 0.5) * 0.25 * f.pin);
    const maxR = Math.hypot(w, h) * (0.8 + f.scroll * 0.5);
    const speed = 0.16 + f.vel * 0.5;
    ctx.globalAlpha = f.alpha;
    const rings: number[] = [];
    for (let k = 0; k < 6; k++) {
      const u = (t * speed + k / 6) % 1;
      rings.push(u * maxR);
      ctx.strokeStyle = k % 3 === 0 ? ink.accent : ink.a;
      ctx.globalAlpha = f.alpha * f.intro * (1 - u) * 0.9;
      ctx.lineWidth = k % 3 === 0 ? 1.6 : 1.1;
      ctx.beginPath();
      ctx.ellipse(cx, cy, u * maxR, u * maxR * 0.62, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Points light as a wave passes, then link to the source: being found.
    for (const n of s.nodes) {
      const d = Math.hypot(n.x - cx, (n.y - cy) / 0.62);
      if (rings.some((r) => Math.abs(r - d) < 6)) n.lit = 1;
      n.lit *= 0.985;
      ctx.globalAlpha = f.alpha * f.intro * (0.2 + n.lit * 0.8);
      dot(ctx, n.x, n.y, n.r + n.lit * 1.6, n.lit > 0.3 ? ink.hot : ink.b);
      if (n.lit > 0.35) {
        ctx.globalAlpha = f.alpha * n.lit * 0.35;
        ctx.strokeStyle = ink.a;
        line(ctx, n.x, n.y, cx, cy);
      }
    }
    ctx.globalAlpha = f.alpha * f.intro;
    dot(ctx, cx, cy, 4, ink.accent);
    // A search bar outline at the source, typing a cursor.
    ctx.strokeStyle = ink.a;
    roundRect(ctx, cx - 90, cy - 16, 180, 32, 16);
    ctx.stroke();
    if (Math.floor(t * 2) % 2) line(ctx, cx - 64, cy - 8, cx - 64, cy + 8);
  },
};

/* ── Ink: flowing ink trails that periodically gather into a letterform ── */
interface Drop {
  x: number;
  y: number;
  hx: number;
  hy: number;
  c: number;
}
export const ink: Scene<{ drops: Drop[]; glyph: [number, number][] }> = {
  trails: 0.93,
  setup(w, h, seed) {
    const r = rng(seed + 11);
    const glyph: [number, number][] = [];
    const c = document.createElement('canvas');
    c.width = 400;
    c.height = 300;
    const g = c.getContext('2d', { willReadFrequently: true })!;
    g.fillStyle = '#fff';
    g.font = `italic 260px ${serif()}`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('Aa', 200, 160);
    const d = g.getImageData(0, 0, 400, 300).data;
    for (let y = 0; y < 300; y += 3) for (let x = 0; x < 400; x += 3) if (d[(y * 400 + x) * 4 + 3]! > 128) glyph.push([x, y]);
    const scale = Math.min(w * 0.9, h * 1.6) / 400;
    const ox = w * 0.62 - 200 * scale;
    const oy = h * 0.5 - 150 * scale;
    const drops = Array.from({ length: 900 }, () => {
      const p = glyph[Math.floor(r() * glyph.length)] ?? [200, 150];
      return { x: r() * w, y: r() * h, hx: ox + p[0] * scale, hy: oy + p[1] * scale, c: r() };
    });
    return { drops, glyph };
  },
  draw(f, s) {
    const { ctx, t, ink, w, h } = f;
    // Gather into the letterform for part of each cycle, then release into the current.
    const cyc = (t % 14) / 14;
    const cycle = f.reduced ? 1 : easeInOut(clamp((cyc - 0.35) / 0.2)) * (1 - easeInOut(clamp((cyc - 0.8) / 0.15)));
    // Mid-page, the ink holds the letterform: the brand taking shape as you read.
    const gather = Math.max(cycle, f.tracked ? Math.sin(clamp((f.scroll - 0.15) / 0.6) * Math.PI) : 0);
    ctx.globalAlpha = f.alpha * 0.9;
    const cols = [ink.a, ink.accent, ink.hot, ink.b];
    for (const d of s.drops) {
      const ang = noise(d.x * 0.004, d.y * 0.004, t * 0.25) * Math.PI * 2;
      let vx = Math.cos(ang) * (1.4 + f.vel * 5);
      let vy = Math.sin(ang) * (1.4 + f.vel * 5);
      vx += (d.hx - d.x) * 0.05 * gather;
      vy += (d.hy - d.y) * 0.05 * gather;
      // The pointer stirs the ink.
      const dx = d.x - f.px * w;
      const dy = d.y - f.py * h;
      const near = Math.exp(-(dx * dx + dy * dy) / 9000) * f.pin;
      vx += (-dy / 60) * near * 6;
      vy += (dx / 60) * near * 6;
      const nx = d.x + vx;
      const ny = d.y + vy;
      ctx.strokeStyle = cols[Math.floor(d.c * 4)]!;
      ctx.lineWidth = d.c > 0.9 ? 1.6 : 0.8;
      line(ctx, d.x, d.y, nx, ny);
      d.x = nx;
      d.y = ny;
      if (d.x < -20 || d.x > w + 20 || d.y < -20 || d.y > h + 20) {
        d.x = Math.random() * w;
        d.y = Math.random() * h;
      }
    }
    if (f.reduced) {
      for (const d of s.drops) dot(ctx, d.hx, d.hy, 1, ink.a);
    }
  },
};

/* ── Gallery: campaign pieces floating in space, flying past with scroll ── */
interface Card {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  kind: number;
  rot: number;
}
export const gallery: Scene<{ cards: Card[] }> = {
  setup(_w, _h, seed) {
    const r = rng(seed + 5);
    return {
      cards: Array.from({ length: 22 }, () => ({ x: r() * 2 - 0.6, y: r() * 1.4 - 0.2, z: r(), w: 0.6 + r() * 0.6, h: 0.8 + r() * 0.5, kind: Math.floor(r() * 4), rot: (r() - 0.5) * 0.3 })),
    };
  },
  draw(f, s) {
    const { ctx, t, ink, w, h } = f;
    const unit = Math.min(w, h) * 0.18;
    const drift = t * (0.025 + f.vel * 0.12) + f.scroll * 2.4;
    const sorted = [...s.cards].sort((a, b) => a.z - b.z);
    for (const c of sorted) {
      const depth = 0.35 + c.z * 0.9;
      let x = ((c.x - drift * depth) % 1.6 + 1.6) % 1.6 - 0.3;
      x = x * w + (f.px - 0.5) * 60 * depth * f.pin;
      const y = c.y * h + (f.py - 0.5) * 40 * depth * f.pin + Math.sin(t * 0.5 + c.z * 9) * 8;
      const cw = unit * c.w * depth;
      const ch = unit * c.h * depth;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(c.rot + Math.sin(t * 0.3 + c.z * 5) * 0.04);
      ctx.globalAlpha = f.alpha * f.intro * (0.25 + c.z * 0.75);
      ctx.fillStyle = c.kind === 1 ? ink.accent : 'rgba(0,0,0,0)';
      roundRect(ctx, -cw / 2, -ch / 2, cw, ch, 6 * depth);
      if (c.kind === 1) {
        ctx.globalAlpha *= 0.1;
        ctx.fill();
        ctx.globalAlpha = f.alpha * f.intro * (0.25 + c.z * 0.75);
      }
      ctx.strokeStyle = c.kind === 1 ? ink.accent : ink.a;
      ctx.lineWidth = 1;
      ctx.stroke();
      // Each piece hints at content: an image, a headline, a quote mark, a play button.
      ctx.strokeStyle = ink.b;
      if (c.kind === 0) {
        line(ctx, -cw * 0.35, ch * 0.2, cw * 0.35, ch * 0.2);
        line(ctx, -cw * 0.35, ch * 0.3, cw * 0.1, ch * 0.3);
        roundRect(ctx, -cw * 0.35, -ch * 0.38, cw * 0.7, ch * 0.48, 3);
        ctx.stroke();
      } else if (c.kind === 2) {
        ctx.fillStyle = ink.b;
        ctx.font = `italic ${ch * 0.5}px ${serif()}`;
        ctx.textAlign = 'center';
        ctx.fillText('“', 0, ch * 0.12);
      } else if (c.kind === 3) {
        ctx.beginPath();
        ctx.moveTo(-cw * 0.08, -ch * 0.1);
        ctx.lineTo(cw * 0.12, 0);
        ctx.lineTo(-cw * 0.08, ch * 0.1);
        ctx.closePath();
        ctx.stroke();
      } else {
        // A headline and a button: the shape of a post, without inventing its words.
        ctx.lineWidth = Math.max(2, ch * 0.05);
        line(ctx, -cw * 0.3, -ch * 0.12, cw * 0.3, -ch * 0.12);
        line(ctx, -cw * 0.3, ch * 0.02, cw * 0.1, ch * 0.02);
        ctx.lineWidth = 1;
        roundRect(ctx, -cw * 0.3, ch * 0.16, cw * 0.32, ch * 0.12, ch * 0.06);
        ctx.stroke();
      }
      ctx.restore();
    }
  },
};
