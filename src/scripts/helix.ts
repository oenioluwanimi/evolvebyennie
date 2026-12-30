/**
 * Discipline helix — the four discipline cards ride a 3D spiral.
 *
 * Position (0…3) comes from scroll through a tall wrapper, with holds so each discipline can be
 * read, and from dragging: a drag moves the helix and the page scroll together, so the two never
 * disagree. A spring smooths everything into one continuous, slightly elastic motion.
 *
 * Two canvases draw the helix strands — one behind the cards and one in front — so the spiral
 * genuinely wraps around them. Light runs along the strands, faster with scroll velocity.
 */
import { velocity } from './velocity';

export interface HelixOptions {
  root: HTMLElement;
  wrapper: HTMLElement;
  cards: HTMLElement[];
  back: HTMLCanvasElement;
  front: HTMLCanvasElement;
  giant?: HTMLElement | null;
  onPosition: (pos: number) => void;
  scrollTo: (y: number, immediate?: boolean) => void;
}

const KEYS: [number, number][] = [
  [0, 0], [0.1, 0], [0.28, 1], [0.38, 1], [0.56, 2], [0.66, 2], [0.84, 3], [1, 3],
];

const posAt = (p: number) => {
  for (let i = 1; i < KEYS.length; i++) {
    const [p1, s1] = KEYS[i]!;
    const [p0, s0] = KEYS[i - 1]!;
    if (p <= p1) {
      const f = (p - p0) / Math.max(1e-6, p1 - p0);
      return s0 + (s1 - s0) * (f * f * (3 - 2 * f));
    }
  }
  return 3;
};
/** The scroll progress at which a discipline is fully in focus (middle of its hold). */
const progressOf = (i: number) => {
  const holds = [0.05, 0.33, 0.61, 0.92];
  return holds[Math.max(0, Math.min(3, i))]!;
};

export function createHelix({ root, wrapper, cards, back, front, giant, onPosition, scrollTo }: HelixOptions) {
  const N = cards.length;
  let target = 0;
  let pos = 0;
  let vel = 0;
  let raf = 0;
  let visible = false;
  let travel = 0;
  let w = 0;
  let h = 0;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const ctxB = back.getContext('2d')!;
  const ctxF = front.getContext('2d')!;
  const ink = { a: '#c6c9cf', b: '#d6b4be' };

  const readInk = () => {
    const cs = getComputedStyle(root);
    ink.a = cs.getPropertyValue('--helix-a').trim() || ink.a;
    ink.b = cs.getPropertyValue('--helix-b').trim() || ink.b;
  };

  const resize = () => {
    const r = back.getBoundingClientRect();
    w = r.width;
    h = r.height;
    for (const c of [back, front]) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    readInk();
  };

  const progress = () => {
    const r = wrapper.getBoundingClientRect();
    return Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight)));
  };
  const yFor = (p: number) => {
    const r = wrapper.getBoundingClientRect();
    return window.scrollY + r.top + p * (r.height - window.innerHeight);
  };

  /* Drag: horizontal movement turns the helix and scrolls the page with it. */
  let drag: { x: number; p: number; i: number; dx: number } | null = null;
  const onDown = (e: PointerEvent) => {
    if (e.button !== 0 || (e.target as Element).closest('a, button')) return;
    e.preventDefault(); // no text selection while turning the helix
    drag = { x: e.clientX, p: progress(), i: Math.round(pos), dx: 0 };
    root.classList.add('is-dragging');
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const onMoveDrag = (e: PointerEvent) => {
    if (!drag) return;
    drag.dx = e.clientX - drag.x;
    // About 380px of drag per discipline.
    const dp = -(drag.dx / 380) * 0.28;
    scrollTo(yFor(Math.min(1, Math.max(0, drag.p + dp))), true);
  };
  const onUp = () => {
    if (!drag) return;
    const { i, dx } = drag;
    drag = null;
    root.classList.remove('is-dragging');
    // Settle by intent: a decisive flick moves on by one; a small nudge snaps back.
    const steps = Math.abs(dx) > 50 ? Math.max(1, Math.round(Math.abs(dx) / 380)) * (dx < 0 ? 1 : -1) : 0;
    go(Math.max(0, Math.min(N - 1, i + steps)));
  };
  const stageEl = back.parentElement!;
  stageEl.addEventListener('pointerdown', onDown);
  stageEl.addEventListener('pointermove', onMoveDrag);
  stageEl.addEventListener('pointerup', onUp);
  stageEl.addEventListener('pointercancel', onUp);

  function go(i: number) {
    scrollTo(yFor(progressOf(i)));
  }

  /* Strands */
  const R = () => Math.min(w * 0.3, 470);
  const RISE = () => h * 0.56;
  const COIL = () => Math.min(w * 0.34, 520);
  const project = (x: number, y: number, z: number) => {
    const f = 1400 / (1400 - z);
    return [w / 2 + x * f, h / 2 + y * f, f] as const;
  };
  const drawStrands = () => {
    ctxB.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctxF.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctxB.clearRect(0, 0, w, h);
    ctxF.clearRect(0, 0, w, h);
    const rise = RISE();
    const turns = Math.PI * 2; // the coil makes a full loop per discipline
    for (let s = 0; s < 3; s++) {
      const offset = (s * Math.PI * 2) / 3;
      const rad = COIL() * (1 + s * 0.06);
      let prev: readonly [number, number, number] | null = null;
      let prevZ = 0;
      const steps = 420;
      for (let k = 0; k <= steps; k++) {
        const u = -1.6 + (k / steps) * (N + 2.2); // in discipline units
        const th = (u - pos) * turns + offset;
        const x = Math.sin(th) * rad;
        const z = Math.cos(th) * rad;
        const y = (u - pos) * rise;
        const pt = project(x, y, z);
        if (prev) {
          const ctx = z > 0 && prevZ > 0 ? ctxF : ctxB;
          const depth = (z / rad + 1) / 2;
          const fadeY = Math.max(0, 1 - Math.abs(y) / (h * 0.75));
          ctx.strokeStyle = s === 1 ? ink.b : ink.a;
          ctx.globalAlpha = (0.08 + depth * 0.6) * fadeY * (s === 2 ? 0.55 : 1);
          ctx.lineWidth = (s === 0 ? 1.3 : 0.8) * pt[2];
          ctx.beginPath();
          ctx.moveTo(prev[0], prev[1]);
          ctx.lineTo(pt[0], pt[1]);
          ctx.stroke();
          // Light travelling along the strand.
          const head = ((travel * (0.8 + s * 0.25) - u * 0.5) % 1 + 1) % 1;
          if (head > 0.975) {
            ctx.globalAlpha = Math.min(1, 0.9 * fadeY * (0.4 + depth));
            ctx.fillStyle = s === 1 ? ink.b : ink.a;
            ctx.beginPath();
            ctx.arc(pt[0], pt[1], 1.8 * pt[2], 0, Math.PI * 2);
            ctx.fill();
          }
        }
        prev = pt;
        prevZ = z;
      }
    }
    ctxB.globalAlpha = 1;
    ctxF.globalAlpha = 1;
    // The front card is glass: strands crossing it are seen faintly through, never over its text.
    const fc = cards.find((c) => c.classList.contains('is-front'));
    if (fc) {
      const cr = fc.getBoundingClientRect();
      const pr = front.getBoundingClientRect();
      ctxF.save();
      ctxF.globalCompositeOperation = 'destination-out';
      ctxF.globalAlpha = 0.9;
      ctxF.beginPath();
      ctxF.roundRect(cr.left - pr.left, cr.top - pr.top, cr.width, cr.height, 14);
      ctxF.fill();
      ctxF.restore();
    }
  };

  const placeCards = () => {
    const r = R();
    const rise = RISE();
    cards.forEach((card, i) => {
      const d = i - pos;
      const th = d * 90;
      const ad = Math.abs(d);
      card.style.transform = `translate(-50%, -50%) translate3d(0, ${(d * rise).toFixed(1)}px, 0) translateZ(-${r.toFixed(0)}px) rotateY(${th.toFixed(2)}deg) translateZ(${r.toFixed(0)}px)`;
      card.style.opacity = String(Math.max(0, 1 - ad * 0.75));
      card.style.filter = ad > 0.04 ? `blur(${Math.min(6, ad * 5).toFixed(1)}px)` : '';
      const on = ad < 0.5;
      card.classList.toggle('is-front', on);
      card.toggleAttribute('inert', !on);
    });
    if (giant) giant.style.transform = `translate3d(0, ${(-pos * 100) / N}%, 0)`;
  };

  const tick = () => {
    raf = 0;
    target = posAt(progress());
    vel = (vel + (target - pos) * 0.09) * 0.76;
    pos += vel;
    travel += 0.006 + velocity.energy() * 0.03;
    placeCards();
    drawStrands();
    onPosition(pos);
    if (visible) raf = requestAnimationFrame(tick);
  };

  const ro = new ResizeObserver(resize);
  ro.observe(back);
  resize();
  const io = new IntersectionObserver(([en]) => {
    visible = Boolean(en?.isIntersecting);
    if (visible && !raf) raf = requestAnimationFrame(tick);
  });
  io.observe(wrapper);

  // A focused link inside a card that is not in front brings that card round.
  const onFocus = (e: FocusEvent) => {
    const i = cards.findIndex((c) => c.contains(e.target as Node));
    if (i >= 0 && Math.round(pos) !== i) go(i);
  };
  root.addEventListener('focusin', onFocus);

  return {
    go,
    refresh: readInk,
    current: () => Math.round(pos),
    dispose() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      root.removeEventListener('focusin', onFocus);
      cards.forEach((c) => {
        c.style.cssText = '';
        c.removeAttribute('inert');
      });
    },
  };
}
