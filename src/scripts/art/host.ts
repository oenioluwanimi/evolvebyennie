/**
 * Art host — one engine for every page's generative artwork.
 *
 * The host owns the canvas lifecycle (DPR, resize, visibility, tab pausing), the pointer (a
 * spring in 0–1 space plus speed), scroll velocity, theme inks and the entrance progress.
 * Scenes are small drawing modules (scenes-*.ts) that receive that state each frame, so each
 * page gets its own visual idea without re-implementing the machinery.
 *
 *   const art = createArt(canvas, 'architecture');
 *   art.setKind('waves');   // morphs: the old scene disperses as the new one assembles
 *
 * Reduced motion: a single, fully-assembled still frame (and re-drawn on theme change).
 */
import { velocity } from '../velocity';
import { scenes, type ArtKind } from './scenes';

export type { ArtKind };

export interface Ink {
  a: string; // primary line
  b: string; // secondary line
  c: string; // faint structure
  accent: string; // rose / oxblood
  hot: string; // highlight
  bg: string; // background, for trails
}

export interface ArtFrame {
  ctx: CanvasRenderingContext2D;
  w: number;
  h: number;
  t: number; // seconds since start
  dt: number;
  px: number; // pointer 0..1 (spring)
  py: number;
  pin: number; // 0..1 how present the pointer is
  speed: number; // pointer speed 0..1
  vel: number; // scroll energy 0..1
  intro: number; // entrance 0..1 (eased)
  /** Progress through the enclosing [data-art-track] (0..1), when the canvas sits in one. */
  scroll: number;
  tracked: boolean;
  /** Page-supplied state, e.g. the selected step of a journey (set with art.set). */
  p: Record<string, number>;
  alpha: number; // scene opacity during morphs
  ink: Ink;
  reduced: boolean;
}

export interface Scene<S = unknown> {
  /** Called once per size; return per-scene state. */
  setup(w: number, h: number, seed: number): S;
  draw(f: ArtFrame, s: S): void;
  /** Scenes that paint trails want the previous frame kept (faded) instead of cleared. */
  trails?: number;
}

const readInk = (el: Element): Ink => {
  const cs = getComputedStyle(el);
  const v = (n: string, d: string) => cs.getPropertyValue(n).trim() || d;
  return {
    a: v('--art-a', '#c6c9cf'),
    b: v('--art-b', 'rgba(245,241,232,.55)'),
    c: v('--art-c', 'rgba(245,241,232,.14)'),
    accent: v('--art-accent', '#d6b4be'),
    hot: v('--art-hot', '#ffffff'),
    bg: v('--art-bg', '#111113'),
  };
};

export function createArt(canvas: HTMLCanvasElement, kind: ArtKind, opts: { seed?: number; introDelay?: number } = {}) {
  const ctx = canvas.getContext('2d')!;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const dpr = Math.min(window.devicePixelRatio || 1, window.innerWidth < 760 ? 1.5 : 2);
  const seed = opts.seed ?? 7;
  let w = 0;
  let h = 0;
  let ink = readInk(canvas);
  let layers: { kind: ArtKind; state: unknown; alpha: number; target: number }[] = [];
  const ptr = { x: 0.62, y: 0.45, tx: 0.62, ty: 0.45, vx: 0, vy: 0, pin: 0, tin: 0, speed: 0 };
  let t = 0;
  let last = performance.now();
  let raf = 0;
  let visible = false;
  let introStart = -1;
  const track = canvas.closest<HTMLElement>('[data-art-track]');
  let scroll = 0;
  const params: Record<string, number> = {};
  const readScroll = () => {
    if (!track) return;
    const r = track.getBoundingClientRect();
    const span = Math.max(1, r.height - window.innerHeight);
    const target = Math.min(1, Math.max(0, -r.top / span));
    scroll += (target - scroll) * (reduced ? 1 : 0.12);
  };

  const scene = (k: ArtKind) => scenes[k] as Scene;
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    w = r.width;
    h = r.height;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    layers = layers.map((l) => ({ ...l, state: scene(l.kind).setup(w, h, seed) }));
    ink = readInk(canvas);
    if (reduced) still();
    else start();
  };

  const onMove = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    // A hidden canvas (closed menu, collapsed panel) has no box: dividing by it would poison the spring with NaN.
    if (!r.width || !r.height) return;
    ptr.tx = (e.clientX - r.left) / r.width;
    ptr.ty = (e.clientY - r.top) / r.height;
    ptr.tin = ptr.tx > -0.1 && ptr.tx < 1.1 && ptr.ty > -0.1 && ptr.ty < 1.1 ? 1 : 0;
  };
  window.addEventListener('pointermove', onMove, { passive: true });

  const drawLayers = (dt: number, intro: number) => {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const trails = layers.reduce((m, l) => Math.max(m, (scene(l.kind).trails ?? 0) * l.alpha), 0);
    if (trails > 0 && !reduced) {
      // Fade toward transparent instead of clearing: motion leaves light behind.
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.globalAlpha = 1 - trails;
      ctx.fillRect(0, 0, w, h);
      ctx.restore();
      ctx.globalAlpha = 1;
    } else ctx.clearRect(0, 0, w, h);
    for (const l of layers) {
      if (l.alpha < 0.005) continue;
      if (l.state == null) l.state = scene(l.kind).setup(w, h, seed);
      ctx.save();
      scene(l.kind).draw(
        { ctx, w, h, t, dt, px: ptr.x, py: ptr.y, pin: ptr.pin, speed: ptr.speed, vel: reduced ? 0 : velocity.energy(), intro, scroll, tracked: !!track, p: params, alpha: l.alpha, ink, reduced },
        l.state,
      );
      ctx.restore();
    }
  };

  function still() {
    if (!w) return;
    t = 6;
    readScroll();
    drawLayers(0, 1);
  }

  const frame = (now: number) => {
    raf = 0;
    if (!visible || document.hidden || !w) return;
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;
    t += dt;
    if (introStart < 0) introStart = t + (opts.introDelay ?? 0);
    const ip = Math.min(1, Math.max(0, (t - introStart) / 2.2));
    const intro = 1 - Math.pow(1 - ip, 3);

    ptr.vx = (ptr.vx + (ptr.tx - ptr.x) * 0.06) * 0.8;
    ptr.vy = (ptr.vy + (ptr.ty - ptr.y) * 0.06) * 0.8;
    ptr.x += ptr.vx;
    ptr.y += ptr.vy;
    ptr.pin += (ptr.tin - ptr.pin) * 0.05;
    ptr.speed += (Math.min(1, Math.hypot(ptr.vx, ptr.vy) * 30) - ptr.speed) * 0.1;

    readScroll();
    for (const l of layers) l.alpha += (l.target - l.alpha) * Math.min(1, dt * 3.2);
    layers = layers.filter((l) => l.target > 0 || l.alpha > 0.01);
    drawLayers(dt, intro);
    raf = requestAnimationFrame(frame);
  };

  const start = () => {
    if (reduced) return still();
    if (visible && !raf && !document.hidden) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };
  const io = new IntersectionObserver(([en]) => {
    visible = Boolean(en?.isIntersecting);
    start();
  }, { rootMargin: '80px' });
  io.observe(canvas);
  if (reduced && track) {
    let q = false;
    window.addEventListener('scroll', () => {
      if (q) return;
      q = true;
      requestAnimationFrame(() => {
        q = false;
        readScroll();
        drawLayers(0, 1);
      });
    }, { passive: true });
  }
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);
  document.addEventListener('visibilitychange', start);

  layers.push({ kind, state: null, alpha: 1, target: 1 });
  resize();

  return {
    get kind() {
      return layers.find((l) => l.target > 0)?.kind ?? kind;
    },
    setKind(next: ArtKind) {
      const cur = layers.find((l) => l.target > 0);
      if (cur?.kind === next) return;
      if (cur) cur.target = 0;
      const existing = layers.find((l) => l.kind === next);
      if (existing) existing.target = 1;
      else layers.push({ kind: next, state: w ? scene(next).setup(w, h, seed) : null, alpha: reduced ? 1 : 0, target: 1 });
      if (reduced) {
        layers = layers.filter((l) => l.target > 0);
        still();
      }
    },
    set(key: string, value: number) {
      params[key] = value;
      if (reduced) still();
    },
    refresh() {
      ink = readInk(canvas);
      if (reduced) still();
    },
    dispose() {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('visibilitychange', start);
    },
  };
}
