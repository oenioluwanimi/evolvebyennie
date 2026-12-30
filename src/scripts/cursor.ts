/**
 * Context-aware creative cursor + magnetic elements.
 * Desktop fine-pointer only; never on touch or reduced motion.
 * Form fields and running text keep native behaviour (the I-beam stays for selection).
 *
 * States
 *   default — a point and a trailing ring that stretches with speed, like something poured
 *   hover   — the ring opens to frame a link
 *   snap    — over a button, the ring leaves the pointer and wraps the button itself
 *   label   — named actions ("View project", "Visit", "Explore"): a pill beside the pointer
 *   drag    — a small glass lens with arrows, for anything that scrolls sideways
 *
 * Usage: data-cursor="View project" · data-cursor="Drag" · data-cursor="hide" · data-magnetic="0.3"
 */
import { springs } from '@/config/motion';

interface Spring {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

const TEXT_SELECTOR = 'p, li, h1, h2, h3, h4, blockquote, dd, figcaption';
const FIELD_SELECTOR = 'input, textarea, select, [contenteditable], iframe, .native-cursor';
const INTERACTIVE = 'a, button, [role="button"], summary, label, [data-cursor-hover]';
const MEDIA = 'img, video, picture, iframe';

/**
 * What the cursor is drawn over: 'dark', 'light', or 'media' (photographs and mid-tones, where
 * no single ink is safe). The ground is the first solid background colour behind the pointer;
 * a canvas counts as its tone's --bg, since every generative scene paints on that colour.
 */
type Ground = 'dark' | 'light' | 'media';
let probe: CanvasRenderingContext2D | null | undefined;
const lumCache = new Map<string, number>();
/** Relative luminance of a solid CSS colour; -1 for anything translucent (look further back). */
function luminance(css: string): number {
  let l = lumCache.get(css);
  probe ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (l === undefined && probe) {
    probe.clearRect(0, 0, 1, 1);
    probe.fillStyle = '#000';
    probe.fillStyle = css;
    probe.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = probe.getImageData(0, 0, 1, 1).data;
    const lin = (v: number) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    l = a! < 250 ? -1 : 0.2126 * lin(r!) + 0.7152 * lin(g!) + 0.0722 * lin(b!);
    lumCache.set(css, l);
  }
  return l ?? -1;
}
const tone = (l: number): Ground => (l > 0.36 ? 'light' : l > 0.12 ? 'media' : 'dark');
function groundAt(x: number, y: number): Ground {
  let el = document.elementFromPoint(x, y);
  for (; el; el = el.parentElement) {
    if (el.matches(MEDIA)) return 'media';
    const cs = getComputedStyle(el);
    if (el instanceof HTMLCanvasElement) {
      const l = luminance(cs.getPropertyValue('--bg').trim() || cs.backgroundColor);
      if (l >= 0) return tone(l);
    }
    if (cs.backgroundImage.includes('url(')) return 'media';
    const l = luminance(cs.backgroundColor);
    if (l >= 0) return tone(l);
  }
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

export function initCursor(): () => void {
  const canUse =
    window.matchMedia('(hover: hover) and (pointer: fine)').matches &&
    !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const root = document.querySelector<HTMLElement>('.cursor');
  if (!canUse || !root) return () => {};

  const dot = root.querySelector<HTMLElement>('.cursor-dot')!;
  const ring = root.querySelector<HTMLElement>('.cursor-ring')!;
  const label = root.querySelector<HTMLElement>('.cursor-text')!;
  const html = document.documentElement;

  const glyph = root.querySelector<HTMLElement>('.cursor-glyph')!;
  const target = { x: -100, y: -100 };
  const pointer = { x: -100, y: -100 };
  const ringPos: Spring = { x: -100, y: -100, vx: 0, vy: 0 };
  let visible = false;
  let raf = 0;
  let snapEl: HTMLElement | null = null;
  const { stiffness, damping } = springs.cursor;

  const loop = () => {
    // Snap: the ring holds the button, leaning a little towards the pointer.
    if (snapEl) {
      const r = snapEl.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      target.x = cx + (pointer.x - cx) * 0.12;
      target.y = cy + (pointer.y - cy) * 0.12;
      ring.style.width = `${r.width + 12}px`;
      ring.style.height = `${r.height + 12}px`;
    } else {
      target.x = pointer.x;
      target.y = pointer.y;
    }
    // semi-implicit Euler spring — smooth, slightly organic trailing
    ringPos.vx = (ringPos.vx + (target.x - ringPos.x) * stiffness) * damping;
    ringPos.vy = (ringPos.vy + (target.y - ringPos.y) * stiffness) * damping;
    ringPos.x += ringPos.vx;
    ringPos.y += ringPos.vy;
    // Stretch along the direction of travel — only for the free ring.
    let deform = '';
    if (!snapEl && (root.dataset.state === 'default' || root.dataset.state === 'hover')) {
      const speed = Math.min(1, Math.hypot(ringPos.vx, ringPos.vy) / 40);
      if (speed > 0.01) {
        const angle = Math.atan2(ringPos.vy, ringPos.vx);
        deform = ` rotate(${angle}rad) scale(${1 + speed * 0.45}, ${1 - speed * 0.25})`;
      }
    }
    ring.style.transform = `translate3d(${ringPos.x}px, ${ringPos.y}px, 0) translate(-50%, -50%)${deform}`;
    raf = requestAnimationFrame(loop);
  };

  // Re-read the ground at most every 90 ms, and after scrolling moves the page beneath.
  let groundAtMs = 0;
  const readGround = () => {
    groundAtMs = performance.now();
    const g = groundAt(pointer.x, pointer.y);
    if (root.dataset.ground !== g) root.dataset.ground = g;
  };
  let groundQueued = 0;
  const onScroll = () => {
    if (!visible || groundQueued) return;
    groundQueued = window.setTimeout(() => {
      groundQueued = 0;
      readGround();
    }, 90);
  };

  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    if (performance.now() - groundAtMs > 90) readGround();
    dot.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
    if (!visible) {
      visible = true;
      ringPos.x = e.clientX;
      ringPos.y = e.clientY;
      root.style.opacity = '1';
    }
  };

  const glyphFor = (text: string) =>
    /drag/i.test(text) ? '' : /visit|live|open site/i.test(text) ? '↗' : /next/i.test(text) ? '→' : /play|watch/i.test(text) ? '▸' : '+';
  const setState = (state: string, text = '', el: HTMLElement | null = null) => {
    root.dataset.state = state;
    label.textContent = text;
    glyph.textContent = state === 'label' ? glyphFor(text) : '';
    if (snapEl !== el) {
      snapEl = el;
      if (!el) {
        ring.style.width = '';
        ring.style.height = '';
        ring.style.borderRadius = '';
      } else {
        ring.style.borderRadius = getComputedStyle(el).borderRadius;
      }
    }
  };

  const onOver = (e: PointerEvent) => {
    const el = e.target as Element | null;
    if (!el?.closest) return;
    if (el.closest(FIELD_SELECTOR)) return setState('hidden');
    const custom = el.closest<HTMLElement>('[data-cursor]');
    if (custom) {
      const v = custom.dataset.cursor ?? '';
      if (v === 'hide') return setState('hidden');
      if (/^drag$/i.test(v)) return setState('drag', 'Drag');
      // A button already names its action: wrap it instead of covering its text with a pill.
      if (custom.matches('.btn, [data-magnetic]')) return setState('snap', '', custom);
      return setState('label', v);
    }
    const magnetic = el.closest<HTMLElement>('[data-magnetic]');
    if (magnetic) return setState('snap', '', magnetic);
    if (el.closest(INTERACTIVE)) return setState('hover');
    if (el.closest(TEXT_SELECTOR)) return setState('text');
    // Over generative artwork the ring becomes a glass lens that refracts what is beneath.
    if (el.closest('[data-cursor-lens]')) return setState('lens');
    setState('default');
  };

  const onLeaveWindow = () => {
    visible = false;
    root.style.opacity = '0';
  };
  const onDown = () => root.classList.add('is-pressed');
  const onUp = () => root.classList.remove('is-pressed');

  html.classList.add('has-cursor');
  root.style.opacity = '0';
  window.addEventListener('pointermove', onMove, { passive: true });
  window.addEventListener('scroll', onScroll, { passive: true });
  document.addEventListener('pointerover', onOver, { passive: true });
  document.documentElement.addEventListener('pointerleave', onLeaveWindow);
  window.addEventListener('pointerdown', onDown);
  window.addEventListener('pointerup', onUp);
  raf = requestAnimationFrame(loop);

  const cleanupMagnetic = initMagnetic();

  return () => {
    cancelAnimationFrame(raf);
    html.classList.remove('has-cursor');
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('scroll', onScroll);
    clearTimeout(groundQueued);
    document.removeEventListener('pointerover', onOver);
    document.documentElement.removeEventListener('pointerleave', onLeaveWindow);
    window.removeEventListener('pointerdown', onDown);
    window.removeEventListener('pointerup', onUp);
    cleanupMagnetic();
  };
}

/** Magnetic pull towards the pointer, with a spring return. Owns `translate` only. */
function initMagnetic(): () => void {
  const items = Array.from(document.querySelectorAll<HTMLElement>('[data-magnetic]'));
  const cleanups: (() => void)[] = [];
  for (const el of items) {
    const strength = Number(el.dataset.magnetic) || 0.28;
    const s: Spring = { x: 0, y: 0, vx: 0, vy: 0 };
    const t = { x: 0, y: 0 };
    let raf = 0;
    let running = false;
    const step = () => {
      s.vx = (s.vx + (t.x - s.x) * springs.magnetic.stiffness) * springs.magnetic.damping;
      s.vy = (s.vy + (t.y - s.y) * springs.magnetic.stiffness) * springs.magnetic.damping;
      s.x += s.vx;
      s.y += s.vy;
      el.style.translate = `${s.x.toFixed(2)}px ${s.y.toFixed(2)}px`;
      if (Math.abs(s.vx) + Math.abs(s.vy) + Math.abs(t.x - s.x) + Math.abs(t.y - s.y) < 0.05) {
        running = false;
        el.style.translate = t.x === 0 && t.y === 0 ? '' : el.style.translate;
        return;
      }
      raf = requestAnimationFrame(step);
    };
    const kick = () => {
      if (!running) {
        running = true;
        raf = requestAnimationFrame(step);
      }
    };
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      t.x = (e.clientX - (r.left + r.width / 2)) * strength;
      t.y = (e.clientY - (r.top + r.height / 2)) * strength;
      kick();
    };
    const leave = () => {
      t.x = 0;
      t.y = 0;
      kick();
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    cleanups.push(() => {
      cancelAnimationFrame(raf);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
      el.style.translate = '';
    });
  }
  return () => cleanups.forEach((fn) => fn());
}
