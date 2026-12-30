/**
 * Section-level motion: scroll reveals, masked line reveals, parallax and smooth scrolling.
 *
 * Declarative API (all optional, all progressive):
 *   data-reveal            fade + rise (default)
 *   data-reveal="lines"    masked line-by-line typographic reveal (SplitText)
 *   data-reveal="stagger"  children rise in sequence
 *   data-reveal="clip"     image/media unmasks upwards
 *   data-reveal-delay="0.2"
 *   data-parallax="0.12"   gentle vertical drift while scrolling (images inside overflow-clipped frames)
 *   data-scrub-x="-30"     horizontal drift in % for oversized typography
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { duration, easing, stagger } from '@/config/motion';

let lenis: Lenis | null = null;

export function getLenis() {
  return lenis;
}

function initSmoothScroll() {
  const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (!fine) return;
  lenis = new Lenis({ lerp: 0.11, anchors: { offset: -96 }, autoRaf: false, prevent: (node) => node.closest?.('[data-lenis-prevent], dialog') !== null });
  document.documentElement.classList.add('has-lenis');
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((t) => lenis?.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
  // Pause smooth scrolling while modal UI is open
  const observer = new MutationObserver(() => {
    const locked = document.documentElement.classList.contains('menu-open') || document.querySelector('dialog[open]');
    if (locked) lenis?.stop();
    else lenis?.start();
  });
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'], subtree: false });
  document.addEventListener('evolve:dialog', () => {
    if (document.querySelector('dialog[open]')) lenis?.stop();
    else lenis?.start();
  });
}

const fontsReady = () =>
  Promise.race([document.fonts?.ready ?? Promise.resolve(), new Promise((r) => setTimeout(r, 1200))]);

function delayOf(el: HTMLElement) {
  return Number(el.dataset.revealDelay ?? 0) || 0;
}

const trigger = (el: Element, start = 'top 86%') => ({ trigger: el, start, once: true });

export async function initMotion() {
  const root = document.documentElement;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    root.classList.add('motion-ready');
    return;
  }
  gsap.registerPlugin(ScrollTrigger, SplitText);
  initSmoothScroll();

  const all = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
  const lineEls = all.filter((el) => el.dataset.reveal === 'lines');
  const others = all.filter((el) => el.dataset.reveal !== 'lines');

  // Set initial states synchronously, then hand control from CSS to GSAP.
  for (const el of others) {
    const kind = el.dataset.reveal || 'fade';
    if (kind === 'stagger') {
      gsap.set(el, { opacity: 1 });
      gsap.set(el.children, { opacity: 0, y: 36 });
    } else if (kind === 'clip') {
      gsap.set(el, { opacity: 1, clipPath: 'inset(100% 0% 0% 0%)' });
    } else {
      gsap.set(el, { opacity: 0, y: 32 });
    }
  }
  gsap.set(lineEls, { opacity: 0 });
  root.classList.add('motion-ready');

  for (const el of others) {
    const kind = el.dataset.reveal || 'fade';
    const delay = delayOf(el);
    if (kind === 'stagger') {
      gsap.to(el.children, { opacity: 1, y: 0, duration: duration.base, ease: easing.out, stagger: stagger.items, delay, scrollTrigger: trigger(el) });
    } else if (kind === 'clip') {
      gsap.to(el, { clipPath: 'inset(0% 0% 0% 0%)', duration: duration.slow, ease: easing.evolve, delay, scrollTrigger: trigger(el, 'top 90%') });
    } else {
      gsap.to(el, { opacity: 1, y: 0, duration: duration.base, ease: easing.out, delay, scrollTrigger: trigger(el) });
    }
  }

  // Masked line reveals need final fonts for correct line breaks.
  await fontsReady();
  for (const el of lineEls) {
    gsap.set(el, { opacity: 1 });
    SplitText.create(el, {
      type: 'lines',
      mask: 'lines',
      linesClass: 'split-line',
      autoSplit: true,
      onSplit(self) {
        return gsap.from(self.lines, {
          yPercent: 108,
          duration: duration.slow,
          ease: easing.out,
          stagger: stagger.lines,
          delay: delayOf(el),
          scrollTrigger: trigger(el, 'top 88%'),
        });
      },
    });
  }

  for (const el of document.querySelectorAll<HTMLElement>('[data-parallax]')) {
    const amount = Number(el.dataset.parallax) || 0.12;
    gsap.fromTo(
      el,
      { yPercent: -amount * 50 },
      { yPercent: amount * 50, ease: 'none', scrollTrigger: { trigger: el.parentElement ?? el, start: 'top bottom', end: 'bottom top', scrub: true } },
    );
  }

  for (const el of document.querySelectorAll<HTMLElement>('[data-scrub-x]')) {
    const x = Number(el.dataset.scrubX) || -20;
    gsap.fromTo(el, { xPercent: 0 }, { xPercent: x, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
  }

  // Words brighten as the reader reaches them — the statement "evolves" into focus.
  for (const el of document.querySelectorAll<HTMLElement>('[data-scrub-words]')) {
    gsap.fromTo(
      el.querySelectorAll('.w'),
      { opacity: 0.16 },
      { opacity: 1, ease: 'none', stagger: 0.06, scrollTrigger: { trigger: el, start: 'top 78%', end: 'bottom 52%', scrub: 0.5 } },
    );
  }

  // Scroll-drawn strokes: <path data-draw> inside an element with data-draw-scope
  for (const scope of document.querySelectorAll<HTMLElement>('[data-draw-scope]')) {
    for (const path of scope.querySelectorAll<SVGPathElement>('path[data-draw]')) {
      const len = path.getTotalLength();
      gsap.fromTo(
        path,
        { strokeDasharray: len, strokeDashoffset: len },
        { strokeDashoffset: 0, ease: 'none', scrollTrigger: { trigger: scope, start: 'top 70%', end: 'bottom 60%', scrub: 0.8 } },
      );
    }
  }

  document.dispatchEvent(new CustomEvent('evolve:motion-ready', { detail: { gsap, ScrollTrigger } }));
  window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
}

export { gsap, ScrollTrigger };
