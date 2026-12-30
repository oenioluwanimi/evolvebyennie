/**
 * Page environments: each page's hero has its own technique, so no two pages share a picture.
 */
import type { Scene } from './host';
import { clamp, dot, ease, font, line, noise, rng, roundRect, serif } from './kit';

/* ── Constellation (Services): four disciplines as star clusters, linked as you look ── */
export const constellation: Scene<{ stars: { x: number; y: number; g: number; z: number }[] }> = {
  setup(w, h, seed) {
    const r = rng(seed + 51);
    const centres = [
      [0.5, 0.32],
      [0.8, 0.3],
      [0.58, 0.72],
      [0.86, 0.7],
    ];
    const stars = Array.from({ length: 120 }, (_, i) => {
      const g = i % 4;
      const [cx, cy] = centres[g]!;
      const a = r() * Math.PI * 2;
      const d = Math.pow(r(), 0.7) * 0.13;
      return { x: (cx! + Math.cos(a) * d) * w, y: (cy! + Math.sin(a) * d * 1.3) * h, g, z: r() };
    });
    return { stars };
  },
  draw(f, s) {
    const { ctx, t, ink, w, h } = f;
    const px = f.px * w;
    const py = f.py * h;
    const pos = s.stars.map((st) => {
      const par = (st.z - 0.5) * 26;
      return [st.x + (f.px - 0.5) * par * 2 + Math.sin(t * 0.3 + st.z * 9) * 3, st.y + (f.py - 0.5) * par + Math.cos(t * 0.25 + st.z * 7) * 3 - f.vel * par * 3] as const;
    });
    // Links form within each cluster as the entrance runs; brighter near the pointer.
    ctx.lineWidth = 1;
    for (let i = 0; i < pos.length; i++) {
      for (let j = i + 4; j < pos.length; j += 4) {
        const a = pos[i]!;
        const b = pos[j]!;
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if (d > 70) continue;
        const near = Math.exp(-((a[0] - px) ** 2 + (a[1] - py) ** 2) / 40000) * f.pin;
        ctx.globalAlpha = f.alpha * f.intro * (0.18 + near * 0.6) * (1 - d / 70);
        ctx.strokeStyle = near > 0.3 ? ink.accent : ink.a;
        line(ctx, a[0], a[1], b[0], b[1]);
      }
    }
    pos.forEach(([x, y], i) => {
      const st = s.stars[i]!;
      const rev = clamp(f.intro * 1.6 - st.z * 0.6);
      ctx.globalAlpha = f.alpha * rev * (0.35 + st.z * 0.65);
      dot(ctx, x, y, 0.8 + st.z * 1.8, st.z > 0.85 ? ink.hot : ink.b);
    });
  },
};

/* ── Journey (Solutions): one road with milestones; a traveller moves along it ── */
export const journey: Scene<{ path: [number, number][]; at: number; v: number; trail: number[] }> = {
  setup(w, h) {
    const path: [number, number][] = [];
    const narrow = w < 760;
    for (let i = 0; i <= 240; i++) {
      const u = i / 240;
      path.push(narrow ? [w * (0.08 + u * 0.84), h * (0.7 - u * 0.4 + Math.sin(u * Math.PI * 3) * 0.08)] : [w * (0.06 + u * 0.9), h * (0.64 - u * 0.3 + Math.sin(u * Math.PI * 3) * 0.12)]);
    }
    return { path, at: 0, v: 0, trail: [] };
  },
  draw(f, s) {
    const { ctx, t, ink } = f;
    const n = s.path.length - 1;
    const stops = 6;
    const stopAt = (m: number) => Math.round(((m + 0.5) / stops) * n);
    const drawn = Math.floor(n * ease(f.intro));
    // The traveller springs to the selected situation (or wanders the road when none is set).
    const stage = f.p.stage;
    const goal = stage === undefined ? ((t * 0.04) % 1) * n : stopAt(stage);
    if (stage === undefined) s.at = goal;
    else {
      s.v = (s.v + (goal - s.at) * 0.02) * 0.86;
      s.at += s.v;
    }
    // Lanes not taken: quieter parallel paths that branch away and rejoin.
    for (const off of [-34, 34, -68, 68]) {
      ctx.globalAlpha = f.alpha * (Math.abs(off) > 40 ? 0.25 : 0.45);
      ctx.strokeStyle = ink.c;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i <= drawn; i += 2) {
        const [x, y] = s.path[i]!;
        const k = Math.sin((i / n) * Math.PI * 6) * off * 0.5 + off * 0.5;
        if (i) ctx.lineTo(x, y + k);
        else ctx.moveTo(x, y + k);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = f.alpha;
    ctx.strokeStyle = ink.a;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    for (let i = 0; i <= drawn; i++) {
      const [x, y] = s.path[i]!;
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.stroke();
    // The travelled part glows.
    const at = Math.max(0, Math.min(drawn, Math.round(s.at)));
    ctx.strokeStyle = ink.accent;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i <= at; i++) {
      const [x, y] = s.path[i]!;
      if (i) ctx.lineTo(x, y);
      else ctx.moveTo(x, y);
    }
    ctx.stroke();
    for (let m = 0; m < stops; m++) {
      const i = stopAt(m);
      if (i > drawn) continue;
      const [x, y] = s.path[i]!;
      const on = stage === m;
      const pulse = on ? 1 + Math.sin(t * 3) * 0.15 : 1;
      ctx.strokeStyle = i <= at ? ink.accent : ink.a;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(x, y, (on ? 11 : 6) * pulse, 0, Math.PI * 2);
      ctx.stroke();
      if (on) {
        ctx.globalAlpha = f.alpha * 0.4;
        ctx.beginPath();
        ctx.arc(x, y, 22 + ((t * 20) % 30), 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = f.alpha;
      }
      ctx.strokeStyle = ink.b;
      line(ctx, x, y - (on ? 12 : 7), x, y - 40);
    }
    const [x, y] = s.path[at]!;
    const [tx, ty] = s.path[Math.max(0, at - 18)]!;
    const g = ctx.createLinearGradient(tx, ty, x, y);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(1, ink.hot);
    ctx.strokeStyle = g;
    ctx.lineWidth = 3;
    line(ctx, tx, ty, x, y);
    dot(ctx, x, y, 4.5, ink.hot);
  },
};

/* ── Prism (Pricing): one white beam enters glass and leaves as a fan of options ── */
export const prism: Scene<object> = {
  setup: () => ({}),
  draw(f) {
    const { ctx, t, ink, w, h } = f;
    const cx = w * 0.72;
    const cy = h * 0.5;
    const S = Math.min(w, h) * 0.24;
    const rot = Math.sin(t * 0.25) * 0.06 + (f.px - 0.5) * 0.15 * f.pin;
    const tri = [0, 1, 2].map((k) => [cx + Math.cos(rot - Math.PI / 2 + (k * Math.PI * 2) / 3) * S, cy + Math.sin(rot - Math.PI / 2 + (k * Math.PI * 2) / 3) * S] as const);
    const inY = cy + (f.py - 0.5) * S * 0.6 * f.pin;
    const hit: [number, number] = [cx - S * 0.45, inY];
    const p = ease(f.intro * 1.3);
    ctx.globalAlpha = f.alpha;
    // Incoming beam.
    ctx.strokeStyle = ink.hot;
    ctx.lineWidth = 2;
    line(ctx, 0, inY + S * 0.2, hit[0] * p, inY + (hit[1] - inY) * p + S * 0.2 * (1 - p));
    // Glass body: layered edges for thickness.
    for (let k = 0; k < 3; k++) {
      ctx.globalAlpha = f.alpha * (0.9 - k * 0.3) * f.intro;
      ctx.strokeStyle = k ? ink.b : ink.a;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      tri.forEach(([x, y], i) => {
        const sx = cx + (x - cx) * (1 - k * 0.06);
        const sy = cy + (y - cy) * (1 - k * 0.06);
        if (i) ctx.lineTo(sx, sy);
        else ctx.moveTo(sx, sy);
      });
      ctx.closePath();
      ctx.stroke();
    }
    ctx.globalAlpha = f.alpha * 0.08 * f.intro;
    ctx.fillStyle = ink.a;
    ctx.fill();
    // Fan of exits: four tones, each a "package", breathing.
    if (f.intro > 0.55) {
      const fan = ease((f.intro - 0.55) / 0.45);
      const out: [number, number] = [cx + S * 0.42, cy + 4];
      ctx.strokeStyle = ink.c;
      line(ctx, hit[0], hit[1], out[0], out[1]);
      const cols = [ink.hot, ink.a, ink.accent, ink.b];
      cols.forEach((c, i) => {
        const ang = (-0.22 + i * 0.15) * fan + Math.sin(t * 0.7 + i) * 0.015 + f.vel * 0.1 * (i - 1.5);
        ctx.globalAlpha = f.alpha * (0.85 - i * 0.12);
        ctx.strokeStyle = c;
        ctx.lineWidth = 2.2 - i * 0.3;
        line(ctx, out[0], out[1], out[0] + Math.cos(ang) * w, out[1] + Math.sin(ang) * w);
      });
    }
  },
};

/* ── Strata (About): topographic contours — layers of experience; the pointer raises ground ── */
export const strata: Scene<object> = {
  setup: () => ({}),
  draw(f) {
    const { ctx, t, ink, w, h } = f;
    const rows = 26;
    const px = f.px * w;
    const py = f.py * h;
    for (let r = 0; r < rows; r++) {
      const rev = clamp(f.intro * 1.5 - (r / rows) * 0.5);
      if (rev <= 0) continue;
      const base = h * (0.08 + (r / rows) * 0.92);
      ctx.beginPath();
      for (let x = 0; x <= w; x += 12) {
        const n = noise(x * 0.004 + r * 0.17, r * 0.21, t * 0.15) * 28;
        const dx = x - px;
        const dy = base - py;
        const lift = Math.exp(-(dx * dx) / 22000 - (dy * dy) / 26000) * 60 * f.pin;
        const y = base + n - lift;
        if (x) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      }
      ctx.globalAlpha = f.alpha * rev * (r % 5 === 0 ? 0.85 : 0.35);
      ctx.strokeStyle = r % 5 === 0 ? ink.accent : ink.a;
      ctx.lineWidth = r % 5 === 0 ? 1.3 : 0.9;
      ctx.stroke();
    }
  },
};

/* ── Press (Insights): a page setting itself — columns of lines, large glyphs sliding through ── */
export const press: Scene<{ glyphs: { ch: string; x: number; y: number; s: number; z: number }[] }> = {
  setup(w, h, seed) {
    const r = rng(seed + 61);
    const chars = 'aegRtvo&?Q';
    return { glyphs: Array.from({ length: 7 }, (_, i) => ({ ch: chars[Math.floor(r() * chars.length)]!, x: r() * w, y: h * (0.2 + r() * 0.7), s: 80 + r() * 220, z: i / 7 })) };
  },
  draw(f, s) {
    const { ctx, t, ink, w, h } = f;
    // Columns of text lines, setting left to right like type on a press.
    const cols = 4;
    const cw = w * 0.13;
    const gap = w * 0.025;
    const x0 = w * 0.42;
    for (let c = 0; c < cols; c++) {
      for (let l = 0; l < 22; l++) {
        const u = clamp(f.intro * 2.2 - c * 0.25 - l * 0.02);
        if (u <= 0) continue;
        const len = cw * (l % 7 === 6 ? 0.45 : 0.75 + ((l * 37 + c * 11) % 25) / 100);
        const y = h * 0.18 + l * 15 + (c % 2) * 30 - f.vel * 30 * (c - 1.5);
        ctx.globalAlpha = f.alpha * (l === 0 ? 0.9 : 0.32);
        ctx.strokeStyle = l === 0 ? ink.accent : ink.a;
        ctx.lineWidth = l === 0 ? 3 : 1.2;
        line(ctx, x0 + c * (cw + gap), y, x0 + c * (cw + gap) + Math.min(len, cw) * ease(u), y);
      }
    }
    // Big italic glyphs drift through, like proofs on the light table.
    for (const g of s.glyphs) {
      const x = ((g.x + t * (12 + g.z * 30)) % (w + g.s)) - g.s * 0.5;
      ctx.globalAlpha = f.alpha * f.intro * (0.08 + g.z * 0.18);
      ctx.fillStyle = g.z > 0.7 ? ink.accent : ink.a;
      ctx.font = `italic ${g.s}px ${serif()}`;
      ctx.fillText(g.ch, x + (f.px - 0.5) * 30 * g.z, g.y);
    }
    // A baseline grid.
    ctx.globalAlpha = f.alpha * 0.5;
    ctx.strokeStyle = ink.c;
    ctx.lineWidth = 1;
    line(ctx, x0 - 20, h * 0.18 - 20, x0 - 20, h * 0.9);
  },
};

/* ── Scan (Website review): a page wireframe being inspected by a sweeping beam ── */
export const scan: Scene<{ boxes: [number, number, number, number][] }> = {
  setup(w, h) {
    const x = w * 0.58;
    const y = h * 0.16;
    const W = Math.min(w * 0.36, h * 0.9);
    const H = h * 0.66;
    const b: [number, number, number, number][] = [
      [x, y, W, H],
      [x + W * 0.05, y + H * 0.08, W * 0.5, H * 0.07],
      [x + W * 0.05, y + H * 0.2, W * 0.34, H * 0.04],
      [x + W * 0.6, y + H * 0.08, W * 0.35, H * 0.3],
      [x + W * 0.05, y + H * 0.45, W * 0.27, H * 0.22],
      [x + W * 0.36, y + H * 0.45, W * 0.27, H * 0.22],
      [x + W * 0.67, y + H * 0.45, W * 0.27, H * 0.22],
      [x + W * 0.05, y + H * 0.76, W * 0.9, H * 0.16],
    ];
    return { boxes: b };
  },
  draw(f, s) {
    const { ctx, t, ink } = f;
    const [X, Y, W, H] = s.boxes[0]!;
    const sweep = f.reduced ? 0.6 : (t * 0.18) % 1.25;
    const sy = Y + H * sweep;
    ctx.globalAlpha = f.alpha * f.intro;
    s.boxes.forEach(([x, y, w, h], i) => {
      const passed = sy > y + h * 0.5;
      ctx.strokeStyle = passed && i ? ink.a : ink.c;
      ctx.lineWidth = i ? 1 : 1.3;
      roundRect(ctx, x, y, w, h, i ? 3 : 10);
      ctx.stroke();
      // Inspected elements get corner brackets — looked at, not graded.
      if (passed && i) {
        const k = 8;
        ctx.strokeStyle = ink.accent;
        ctx.beginPath();
        ctx.moveTo(x - 4, y - 4 + k);
        ctx.lineTo(x - 4, y - 4);
        ctx.lineTo(x - 4 + k, y - 4);
        ctx.moveTo(x + w + 4 - k, y + h + 4);
        ctx.lineTo(x + w + 4, y + h + 4);
        ctx.lineTo(x + w + 4, y + h + 4 - k);
        ctx.stroke();
      }
    });
    if (sweep <= 1) {
      const g = ctx.createLinearGradient(0, sy - 60, 0, sy);
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, ink.accent);
      ctx.globalAlpha = f.alpha * 0.25 * f.intro;
      ctx.fillStyle = g;
      ctx.fillRect(X, sy - 60, W, 60);
      ctx.globalAlpha = f.alpha * f.intro;
      ctx.strokeStyle = ink.hot;
      ctx.lineWidth = 1.4;
      line(ctx, X - 14, sy, X + W + 14, sy);
    }
    ctx.fillStyle = ink.b;
    ctx.font = `500 11px ${font()}`;
    ctx.globalAlpha = f.alpha * f.intro * 0.8;
    ctx.fillText(`INSPECTING · ${String(Math.min(100, Math.round(sweep * 80))).padStart(2, '0')}`, X, Y - 12);
  },
};

/* ── Signal (Contact, Start): two points in conversation — a waveform passing between ── */
export const signal: Scene<object> = {
  setup: () => ({}),
  draw(f) {
    const { ctx, t, ink, w, h } = f;
    const ax = w * 0.46;
    const bx = w * 0.94;
    const y = h * 0.5;
    const span = (bx - ax) * ease(f.intro);
    for (let k = 0; k < 5; k++) {
      ctx.beginPath();
      for (let x = 0; x <= span; x += 4) {
        const u = x / (bx - ax);
        const env = Math.sin(u * Math.PI);
        const amp = (30 + k * 14) * env * (0.6 + 0.4 * Math.sin(t * 0.9 + k)) * (1 + f.vel * 1.5 + f.speed * 0.6);
        const yy = y + Math.sin(u * (10 + k * 3) - t * (2 + k * 0.4)) * amp * Math.cos(t * 0.3 + k * 0.8);
        if (x) ctx.lineTo(ax + x, yy);
        else ctx.moveTo(ax + x, yy);
      }
      ctx.globalAlpha = f.alpha * (k === 0 ? 0.9 : 0.3);
      ctx.strokeStyle = k === 0 ? ink.accent : ink.a;
      ctx.lineWidth = k === 0 ? 1.6 : 1;
      ctx.stroke();
    }
    ctx.globalAlpha = f.alpha;
    dot(ctx, ax, y, 4, ink.hot);
    if (f.intro > 0.95) dot(ctx, bx, y, 4, ink.accent);
  },
};

/* ── Field (FAQ, Lab, default): a calm flow field of short marks; it combs toward the pointer ── */
export const field: Scene<{ pts: [number, number][] }> = {
  setup(w, h) {
    const pts: [number, number][] = [];
    for (let y = 20; y < h; y += 28) for (let x = 20; x < w; x += 28) pts.push([x, y]);
    return { pts };
  },
  draw(f, s) {
    const { ctx, t, ink, w, h } = f;
    const px = f.px * w;
    const py = f.py * h;
    ctx.lineWidth = 1;
    for (const [x, y] of s.pts) {
      const rev = clamp(f.intro * 1.8 - (x / w) * 0.8);
      if (rev <= 0) continue;
      let a = noise(x * 0.005, y * 0.005, t * 0.2) * Math.PI;
      const dx = px - x;
      const dy = py - y;
      const near = Math.exp(-(dx * dx + dy * dy) / 18000) * f.pin;
      a = a * (1 - near) + Math.atan2(dy, dx) * near;
      const L = 7 + near * 7 + f.vel * 8;
      ctx.globalAlpha = f.alpha * rev * (0.25 + near * 0.6);
      ctx.strokeStyle = near > 0.4 ? ink.accent : ink.a;
      line(ctx, x - Math.cos(a) * L, y - Math.sin(a) * L, x + Math.cos(a) * L, y + Math.sin(a) * L);
    }
  },
};
