/**
 * Lab 01 — Gravity type. A small rigid-body playground: the letters of "evolve." and a few
 * brand objects fall, collide, roll and stack. Grab one and throw it.
 *
 * Physics: circles with position/velocity integration, impulse-based collision with
 * restitution and friction, and angular velocity from rolling contact so glyphs turn as they
 * tumble. ~30 bodies, so pairwise collision is plenty. Canvas 2D; paused off-screen.
 */
interface Body {
  x: number;
  y: number;
  vx: number;
  vy: number;
  a: number;
  w: number;
  r: number;
  m: number;
  kind: 'glyph' | 'chrome' | 'ring' | 'dot';
  glyph?: string;
}

export function createGravity(canvas: HTMLCanvasElement, opts: { reduced: boolean; word?: string; objects?: number }) {
  const ctx = canvas.getContext('2d')!;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  let W = 0;
  let H = 0;
  let gravity = 1;
  const bodies: Body[] = [];
  let ink = { fg: '#f5f1e8', accent: '#d6b4be', sig: '#651d32', silver: '#c6c9cf' };
  let font = 'sans-serif';

  const readInk = () => {
    const cs = getComputedStyle(canvas);
    ink = {
      fg: cs.getPropertyValue('--fg').trim() || ink.fg,
      accent: cs.getPropertyValue('--accent').trim() || ink.accent,
      sig: cs.getPropertyValue('--signature').trim() || ink.sig,
      silver: '#c6c9cf',
    };
    font = getComputedStyle(document.documentElement).getPropertyValue('--font-display').trim() || font;
  };

  const resize = () => {
    const r = canvas.getBoundingClientRect();
    W = r.width;
    H = r.height;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    readInk();
  };

  const add = (b: Partial<Body> & Pick<Body, 'r' | 'kind'>) => {
    bodies.push({ x: W / 2, y: -40, vx: 0, vy: 0, a: 0, w: 0, m: b.r * b.r, ...b } as Body);
  };

  const seed = () => {
    bodies.length = 0;
    const unit = Math.max(26, Math.min(64, W / 15));
    const word = opts.word ?? 'evolve.';
    const big = opts.word ? 1.9 : 1;
    word.split('').forEach((g, i) => {
      add({ kind: g === '.' ? 'dot' : 'glyph', glyph: g, r: (g === '.' ? unit * 0.42 : unit) * big, x: W * (opts.word ? 0.5 - (word.length - 1) * 0.09 : 0.18) + i * unit * 1.9 * big, y: -i * 90 - 40, a: (Math.random() - 0.5) * 0.6 });
    });
    const k = (opts.objects ?? 15) / 15;
    for (let i = 0; i < Math.round(9 * k); i++) add({ kind: 'chrome', r: unit * (0.35 + Math.random() * 0.45), x: Math.random() * W, y: -300 - i * 80 });
    for (let i = 0; i < Math.round(6 * k); i++) add({ kind: 'ring', r: unit * (0.5 + Math.random() * 0.3), x: Math.random() * W, y: -700 - i * 90 });
  };

  /* Pointer: grab the body under the pointer and move it with a spring; release throws it. */
  let grabbed: Body | null = null;
  const pointer = { x: 0, y: 0, px: 0, py: 0 };
  const local = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top] as const;
  };
  const onDown = (e: PointerEvent) => {
    const [x, y] = local(e);
    pointer.x = pointer.px = x;
    pointer.y = pointer.py = y;
    grabbed = bodies.find((b) => Math.hypot(b.x - x, b.y - y) < b.r + 6) ?? null;
    if (grabbed) {
      canvas.setPointerCapture(e.pointerId);
      canvas.classList.add('is-grabbing');
      e.preventDefault();
    } else {
      // Empty space: a small shockwave.
      for (const b of bodies) {
        const dx = b.x - x;
        const dy = b.y - y;
        const d = Math.hypot(dx, dy) || 1;
        const f = Math.max(0, 1 - d / 260) * 14;
        b.vx += (dx / d) * f;
        b.vy += (dy / d) * f - f * 0.3;
      }
    }
  };
  const onMove = (e: PointerEvent) => {
    const [x, y] = local(e);
    pointer.x = x;
    pointer.y = y;
  };
  const onUp = () => {
    grabbed = null;
    canvas.classList.remove('is-grabbing');
  };
  canvas.addEventListener('pointerdown', onDown);
  canvas.addEventListener('pointermove', onMove);
  canvas.addEventListener('pointerup', onUp);
  canvas.addEventListener('pointercancel', onUp);

  const step = (dt: number) => {
    const g = 1500 * gravity;
    for (const b of bodies) {
      if (b === grabbed) {
        // Follow the pointer on a stiff spring so the throw carries real velocity.
        b.vx = (pointer.x - b.x) / dt * 0.35;
        b.vy = (pointer.y - b.y) / dt * 0.35;
      } else {
        b.vy += g * dt;
        if (gravity === 0) {
          b.vx *= 0.995;
          b.vy *= 0.995;
        }
      }
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.a += b.w * dt;
      b.w *= 0.995;
      // Walls (open top so new bodies can fall in).
      const e = 0.45;
      if (b.y + b.r > H) {
        b.y = H - b.r;
        b.vy = -b.vy * e;
        b.vx *= 0.985;
        b.w = b.vx / b.r; // roll without slipping
      }
      if (gravity === 0 && b.y - b.r < 0) {
        b.y = b.r;
        b.vy = -b.vy * e;
      }
      if (b.x - b.r < 0) {
        b.x = b.r;
        b.vx = -b.vx * e;
      }
      if (b.x + b.r > W) {
        b.x = W - b.r;
        b.vx = -b.vx * e;
      }
    }
    // Pairwise collisions.
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) {
        const a = bodies[i]!;
        const b = bodies[j]!;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const d = Math.hypot(dx, dy);
        const min = a.r + b.r;
        if (d >= min || d === 0) continue;
        const nx = dx / d;
        const ny = dy / d;
        const overlap = min - d;
        const ia = a === grabbed ? 0 : 1 / a.m;
        const ib = b === grabbed ? 0 : 1 / b.m;
        const sum = ia + ib || 1;
        a.x -= nx * overlap * (ia / sum);
        a.y -= ny * overlap * (ia / sum);
        b.x += nx * overlap * (ib / sum);
        b.y += ny * overlap * (ib / sum);
        const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rv > 0) continue;
        const jn = (-(1 + 0.4) * rv) / sum;
        a.vx -= jn * nx * ia;
        a.vy -= jn * ny * ia;
        b.vx += jn * nx * ib;
        b.vy += jn * ny * ib;
        // Tangential contact spins both bodies.
        const tv = (b.vx - a.vx) * -ny + (b.vy - a.vy) * nx;
        a.w += (tv / a.r) * 0.08;
        b.w -= (tv / b.r) * 0.08;
      }
    }
  };

  const draw = () => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    for (const b of bodies) {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.a);
      if (b.kind === 'glyph') {
        ctx.fillStyle = ink.fg;
        ctx.font = `600 ${b.r * 2.1}px ${font}`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.glyph!, 0, -b.r * 0.12);
      } else if (b.kind === 'dot') {
        ctx.fillStyle = ink.accent;
        ctx.beginPath();
        ctx.arc(0, 0, b.r, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.kind === 'chrome') {
        const gr = ctx.createRadialGradient(-b.r * 0.35, -b.r * 0.4, b.r * 0.05, 0, 0, b.r);
        gr.addColorStop(0, '#ffffff');
        gr.addColorStop(0.35, ink.silver);
        gr.addColorStop(0.75, '#4a4b52');
        gr.addColorStop(1, '#16161a');
        ctx.fillStyle = gr;
        ctx.beginPath();
        ctx.arc(0, 0, b.r, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.strokeStyle = ink.accent;
        ctx.lineWidth = b.r * 0.22;
        ctx.beginPath();
        ctx.arc(0, 0, b.r * 0.86, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = ink.sig;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(0, 0, b.r * 0.86, -0.4, 0.8);
        ctx.stroke();
      }
      ctx.restore();
    }
  };

  let raf = 0;
  let visible = false;
  let last = performance.now();
  const frame = (t: number) => {
    raf = 0;
    const dt = Math.min(1 / 30, (t - last) / 1000);
    last = t;
    // Sub-steps keep stacks stable.
    for (let k = 0; k < 3; k++) step(dt / 3);
    draw();
    if (visible && !document.hidden) raf = requestAnimationFrame(frame);
  };
  const start = () => {
    if (visible && !raf && !document.hidden) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };
  const io = new IntersectionObserver(([en]) => {
    visible = Boolean(en?.isIntersecting);
    start();
  });
  io.observe(canvas);
  document.addEventListener('visibilitychange', start);
  new ResizeObserver(() => {
    const first = !W;
    resize();
    if (first) seed();
  }).observe(canvas);
  resize();
  seed();
  if (opts.reduced) {
    // Settle the scene instantly, then wait for interaction.
    for (let i = 0; i < 900; i++) step(1 / 120);
    draw();
  }

  return {
    setGravity(on: boolean) {
      gravity = on ? 1 : 0;
      if (!on) for (const b of bodies) b.vy -= 120 + Math.random() * 200;
    },
    reset: seed,
    refresh: readInk,
  };
}
