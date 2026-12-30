/**
 * Scroll velocity — one shared, smoothed signal for every kinetic system on the page
 * (hero streaks, marquees, velocity skew, the closing metamorphosis).
 *
 * Works with Lenis or native scrolling: it samples window.scrollY once per frame while the page
 * is moving and sleeps when it is still. Values are in px per 60 Hz frame, signed (down = +).
 *
 *   velocity.get()      smoothed signed velocity
 *   velocity.energy()   0–1, eased magnitude — the "how dramatic should this be" dial
 *   velocity.on(fn)     called every frame while moving; returns an unsubscribe
 *
 * Also drives `[data-velocity-skew]` elements: they lean with the scroll and settle on a spring.
 */
type Listener = (v: number, energy: number) => void;

let v = 0;
let raw = 0;
let lastY = 0;
let lastT = 0;
let raf = 0;
let started = false;
let still = 0;
const listeners = new Set<Listener>();
let skewEls: HTMLElement[] = [];
let skew = 0;
let skewVel = 0;

const energyOf = (x: number) => 1 - Math.exp(-Math.abs(x) / 22);

function frame(t: number) {
  const y = window.scrollY;
  const dt = Math.max(8, Math.min(64, t - lastT || 16.7));
  raw = ((y - lastY) / dt) * 16.7;
  lastY = y;
  lastT = t;
  // Rise quickly, fall a little slower: momentum, then release.
  const k = Math.abs(raw) > Math.abs(v) ? 0.35 : 0.08;
  v += (raw - v) * k;
  const e = energyOf(v);
  for (const fn of listeners) fn(v, e);

  if (skewEls.length) {
    const target = Math.max(-7, Math.min(7, v * 0.18));
    skewVel = (skewVel + (target - skew) * 0.12) * 0.72;
    skew += skewVel;
    const s = Math.abs(skew) < 0.01 ? '' : `skewY(${skew.toFixed(2)}deg)`;
    for (const el of skewEls) el.style.transform = s;
  }

  if (Math.abs(v) < 0.02 && Math.abs(skew) < 0.01 && raw === 0) {
    if (++still > 20) {
      v = 0;
      raf = 0;
      for (const fn of listeners) fn(0, 0);
      return;
    }
  } else still = 0;
  raf = requestAnimationFrame(frame);
}

function wake() {
  if (raf) return;
  lastY = window.scrollY;
  lastT = performance.now();
  still = 0;
  raf = requestAnimationFrame(frame);
}

function start() {
  if (started) return;
  started = true;
  lastY = window.scrollY;
  window.addEventListener('scroll', wake, { passive: true });
  if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    skewEls = Array.from(document.querySelectorAll<HTMLElement>('[data-velocity-skew]'));
  }
}

export const velocity = {
  get: () => v,
  energy: () => energyOf(v),
  on(fn: Listener) {
    start();
    listeners.add(fn);
    return () => listeners.delete(fn);
  },
  start,
};
