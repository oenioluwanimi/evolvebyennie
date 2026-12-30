/**
 * Kinetic marquee engine for [data-kinetic] sections.
 *
 * Each [data-kinetic-row] drifts at its own base speed (data-speed, px/frame; sign = direction).
 * Scroll velocity is added on top: scroll faster and the type surges; scroll up and every row
 * reverses. The rows also lean (skewX) and gain weight with momentum, then relax on a spring —
 * acceleration, tension, release. A pointer "torch" turns outlined words solid where it passes.
 *
 * Runs only while visible; static under reduced motion (the words remain as plain text).
 */
import { velocity } from './velocity';

interface Row {
  el: HTMLElement;
  tracks: HTMLElement[];
  base: number;
  x: number;
  width: number;
}

export function initKinetic(section: HTMLElement) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rows: Row[] = Array.from(section.querySelectorAll<HTMLElement>('[data-kinetic-row]')).map((el) => ({
    el,
    tracks: Array.from(el.querySelectorAll<HTMLElement>('[data-kinetic-track]')),
    base: Number(el.dataset.speed) || 1,
    x: 0,
    width: 0,
  }));
  if (!rows.length || reduced) return;

  const measure = () => {
    for (const r of rows) r.width = (r.tracks[0]?.scrollWidth ?? 0) / 2; // the track holds the phrase twice
  };
  measure();
  new ResizeObserver(measure).observe(section);
  document.fonts?.ready.then(measure);

  let boost = 0;
  let dir = 1;
  let lean = 0;
  let leanV = 0;
  let weight = 0;
  let lastW = 420;
  let raf = 0;
  let visible = false;
  let last = performance.now();

  // Pointer torch: a soft circle that reveals the solid layer through the outlines.
  const onMove = (e: PointerEvent) => {
    for (const row of rows) {
      const r = row.el.getBoundingClientRect();
      row.el.style.setProperty('--tx', `${e.clientX - r.left}px`);
      row.el.style.setProperty('--ty', `${e.clientY - r.top}px`);
    }
  };
  section.addEventListener('pointermove', onMove, { passive: true });
  section.addEventListener('pointerenter', () => section.classList.add('is-lit'));
  section.addEventListener('pointerleave', () => section.classList.remove('is-lit'));

  const tick = (t: number) => {
    const dt = Math.min(3, (t - last) / 16.7);
    last = t;
    const v = velocity.get();
    if (Math.abs(v) > 0.4) dir = v > 0 ? 1 : -1;
    // Momentum: velocity pumps the boost quickly, friction bleeds it away slowly.
    boost += (Math.min(60, Math.abs(v) * 1.4) - boost) * (Math.abs(v) * 1.4 > boost ? 0.3 : 0.045);
    const targetLean = Math.max(-14, Math.min(14, -v * 0.35));
    leanV = (leanV + (targetLean - lean) * 0.1) * 0.78;
    lean += leanV;
    weight += (Math.min(1, boost / 30) - weight) * 0.12;

    for (const r of rows) {
      if (!r.width) continue;
      r.x -= (r.base + Math.sign(r.base) * boost) * dir * dt;
      r.x = ((r.x % r.width) + r.width) % r.width;
      const tf = `translate3d(${-r.x}px,0,0) skewX(${(lean * Math.sign(r.base)).toFixed(2)}deg)`;
      for (const tr of r.tracks) tr.style.transform = tf;
    }
    // Weight changes re-lay text, so only write when it visibly changes.
    const w = Math.round((420 + weight * 280) / 10) * 10;
    if (w !== lastW) {
      lastW = w;
      section.style.setProperty('--k-wght', String(w));
      section.style.setProperty('--k-stretch', (1 + weight * 0.16).toFixed(3));
    }
    raf = visible ? requestAnimationFrame(tick) : 0;
  };

  let inView = false;
  const update = () => {
    visible = inView && !document.hidden;
    if (visible && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(tick);
    }
  };
  new IntersectionObserver(([en]) => {
    inView = Boolean(en?.isIntersecting);
    update();
  }, { rootMargin: '120px 0px' }).observe(section);
  document.addEventListener('visibilitychange', update);
  section.classList.add('is-kinetic');
}

export function initAllKinetic() {
  document.querySelectorAll<HTMLElement>('[data-kinetic]').forEach(initKinetic);
}
