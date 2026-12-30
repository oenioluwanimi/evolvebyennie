/**
 * Page transitions — the studio's signature between pages.
 *
 * Each destination has its own choreography, played over the page being left (≈0.45s) and
 * answered on arrival by a reveal that hands over to that page's own entrance:
 *
 *   home       speed lines race across; on arrival the screen zooms through the "e"
 *   services   geometry assembles: columns drop in along a hairline grid, then part
 *   work       the clicked image expands to fill the screen; arrival opens it to a slit
 *   pricing    a liquid-glass pill swells into a sheet, then contracts into the header
 *   solutions  paths branch out from the click, the environment fills, then recedes
 *   about      cinema: a letterbox closes, then opens to widescreen before the film
 *   insights   kinetic type rows sweep in like a press run, and sweep out
 *   contact    a signal line opens into a door
 *   (other)    a quieter speed-line wipe
 *
 * Rules: only same-origin, same-tab, unmodified left clicks on ordinary links are taken;
 * everything else is left to the browser. Reduced motion → no interception at all.
 * A newer click during an exit retargets it; Escape cancels it. Back/forward restores
 * from the cache with the overlay cleared. If anything fails, the cover hides itself.
 */

const KEY = 'evolve-pt';
const root = document.documentElement;
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const EVOLVE = 'cubic-bezier(0.76, 0, 0.24, 1)';
const OUT = 'cubic-bezier(0.22, 1, 0.36, 1)';

export type Variant = 'home' | 'services' | 'work' | 'pricing' | 'solutions' | 'about' | 'insights' | 'contact' | 'default';

export function variantFor(path: string): Variant {
  const p = path.replace(/\/$/, '') || '/';
  if (p === '/') return 'home';
  if (p.startsWith('/services') || p === '/service-finder') return 'services';
  if (p.startsWith('/work')) return 'work';
  if (p === '/pricing') return 'pricing';
  if (p.startsWith('/solutions')) return 'solutions';
  if (p === '/about') return 'about';
  if (p.startsWith('/insights')) return 'insights';
  if (p === '/contact' || p === '/start-a-project') return 'contact';
  return 'default';
}

/** The cover colour matches the destination's opening environment, so the reveal is seamless. */
function coverColour(v: Variant) {
  const light = root.dataset.theme === 'light';
  const base = light ? '#f5f1e8' : '#111113';
  const inverse = light ? '#111113' : '#f5f1e8';
  switch (v) {
    case 'pricing':
      return '#cfd2d7';
    case 'about':
      return '#dcc0c8';
    case 'solutions':
    case 'insights':
      return inverse;
    case 'contact':
      return '#651d32';
    default:
      return base;
  }
}
/** Ink that reads on the cover. */
const coverInk = (bg: string) => (['#111113', '#651d32'].includes(bg) ? '#f5f1e8' : '#111113');

/** Links the transition should take. Exported for tests of the rules. */
export function shouldIntercept(e: MouseEvent, a: HTMLAnchorElement | null, here: Location = location): a is HTMLAnchorElement {
  if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return false;
  if (a.target && a.target !== '_self') return false;
  if (a.hasAttribute('download') || a.dataset.noTransition !== undefined || a.closest('[data-no-transition]')) return false;
  const href = a.getAttribute('href');
  if (!href || href.startsWith('#') || /^(mailto|tel|sms|javascript):/i.test(href)) return false;
  let url: URL;
  try {
    url = new URL(a.href, here.href);
  } catch {
    return false;
  }
  if (url.origin !== here.origin) return false;
  if (/\.(pdf|xml|txt|json|png|jpe?g|webp|svg|zip)$/i.test(url.pathname) || url.pathname.startsWith('/api/')) return false;
  // Same page (possibly a hash on it): native behaviour.
  if (url.pathname.replace(/\/$/, '') === here.pathname.replace(/\/$/, '') && url.search === here.search) return false;
  return true;
}

/* ── Tiny DOM + animation helpers ── */
const make = (cls: string, css: Partial<CSSStyleDeclaration> = {}, parent?: HTMLElement) => {
  const el = document.createElement('div');
  el.className = cls;
  Object.assign(el.style, css);
  parent?.appendChild(el);
  return el;
};
const play = (el: Element, k: Keyframe[], o: KeyframeAnimationOptions) => el.animate(k, { fill: 'both', ...o }).finished.catch(() => undefined);

let layer: HTMLElement | null = null;
const freshLayer = () => {
  layer?.remove();
  layer = make('pt', {}, document.body);
  layer.setAttribute('aria-hidden', 'true');
  return layer;
};
const clearLayer = () => {
  layer?.remove();
  layer = null;
};

interface Ctx {
  bg: string;
  ink: string;
  x: number; // click point, px
  y: number;
  img?: string;
  imgRect?: DOMRect;
  label: string;
}

/* ── Exits: play over the current page, end fully covered in ctx.bg ── */
const exits: Record<Variant, (L: HTMLElement, c: Ctx) => Promise<unknown>> = {
  home(L, c) {
    const lines = Array.from({ length: 22 }, (_, i) =>
      make('ptx-streak', { top: `${(i / 22) * 100 + Math.random() * 3}%`, background: `linear-gradient(90deg, transparent, ${c.ink})` }, L),
    );
    const cover = make('ptx-fill', { background: c.bg }, L);
    lines.forEach((l, i) => play(l, [{ transform: 'translateX(-110%) scaleX(.4)' }, { transform: 'translateX(120%) scaleX(1.4)' }], { duration: 420, delay: (i % 6) * 22, easing: 'cubic-bezier(.5,0,.2,1)' }));
    return play(cover, [{ clipPath: 'polygon(0 0, 0 0, -12% 100%, -12% 100%)' }, { clipPath: 'polygon(0 0, 112% 0, 100% 100%, -12% 100%)' }], { duration: 440, delay: 60, easing: EVOLVE });
  },
  services(L, c) {
    const n = window.innerWidth < 700 ? 5 : 9;
    const done: Promise<unknown>[] = [];
    for (let i = 0; i < n; i++) {
      const left = `${(i / n) * 100}%`;
      const rule = make('ptx-rule', { left, background: c.ink }, L);
      play(rule, [{ transform: 'scaleY(0)', opacity: 0.5 }, { transform: 'scaleY(1)', opacity: 0.22 }], { duration: 260, easing: OUT, delay: i * 14 });
      const col = make('ptx-col', { left, width: `calc(${100 / n}% + 1px)`, background: c.bg, transformOrigin: i % 2 ? 'bottom' : 'top' }, L);
      done.push(play(col, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 380, delay: 90 + Math.abs(i - (n - 1) / 2) * 28, easing: EVOLVE }));
    }
    return Promise.all(done);
  },
  work(L, c) {
    if (c.img && c.imgRect && c.imgRect.width > 40) {
      const r = c.imgRect;
      const fill = make('ptx-fill', { background: c.bg }, L);
      const pic = make('ptx-pic', { backgroundImage: `url("${c.img}")` }, L);
      play(fill, [{ opacity: 0 }, { opacity: 1 }], { duration: 360, easing: 'linear' });
      const W = window.innerWidth;
      const H = window.innerHeight;
      return play(
        pic,
        [
          { clipPath: `inset(${r.top}px ${W - r.right}px ${H - r.bottom}px ${r.left}px round 12px)`, transform: 'scale(1)' },
          { clipPath: 'inset(0px 0px 0px 0px round 0px)', transform: 'scale(1.03)' },
        ],
        { duration: 520, easing: EVOLVE },
      );
    }
    const a = make('ptx-fill', { background: '#651d32' }, L);
    const b = make('ptx-fill', { background: c.bg }, L);
    play(a, [{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }], { duration: 380, easing: EVOLVE });
    return play(b, [{ transform: 'translateX(100%)' }, { transform: 'translateX(0)' }], { duration: 400, delay: 90, easing: EVOLVE });
  },
  pricing(L, c) {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const s = 34;
    const fill = make('ptx-fill', { background: c.bg }, L);
    const glass = make('ptx-glass', {}, L);
    const from = `inset(${c.y - s}px ${W - c.x - s * 2}px ${H - c.y - s}px ${c.x - s * 2}px round 999px)`;
    play(fill, [{ opacity: 0 }, { opacity: 0 }, { opacity: 1 }], { duration: 480, easing: 'linear' });
    play(glass, [{ clipPath: from }, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }], { duration: 480, easing: 'cubic-bezier(.3,1.25,.5,1)' });
    return play(fill, [{ clipPath: from }, { clipPath: 'inset(0px 0px 0px 0px round 0px)' }], { duration: 480, easing: 'cubic-bezier(.3,1.25,.5,1)' });
  },
  solutions(L, c) {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('class', 'ptx-svg');
    svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
    for (let i = 0; i < 9; i++) {
      const ang = (i / 9) * Math.PI * 2 + Math.random() * 0.4;
      const ex = c.x + Math.cos(ang) * W;
      const ey = c.y + Math.sin(ang) * W;
      const mx = c.x + Math.cos(ang - 0.5) * W * 0.25;
      const my = c.y + Math.sin(ang - 0.5) * W * 0.25;
      const p = document.createElementNS(ns, 'path');
      p.setAttribute('d', `M${c.x},${c.y} Q${mx},${my} ${ex},${ey}`);
      p.setAttribute('stroke', i % 3 ? coverInk(root.dataset.theme === 'light' ? '#f5f1e8' : '#111113') : '#d6b4be');
      p.setAttribute('pathLength', '1');
      svg.appendChild(p);
      play(p, [{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 340, delay: i * 12, easing: OUT });
    }
    L.appendChild(svg);
    const fill = make('ptx-fill', { background: c.bg }, L);
    return play(fill, [{ clipPath: `circle(0px at ${c.x}px ${c.y}px)` }, { clipPath: `circle(${Math.hypot(W, H)}px at ${c.x}px ${c.y}px)` }], { duration: 440, delay: 120, easing: EVOLVE });
  },
  about(L, c) {
    const top = make('ptx-bar ptx-bar-top', { background: c.bg }, L);
    const bot = make('ptx-bar ptx-bar-bot', { background: c.bg }, L);
    const seam = make('ptx-seam', { background: '#651d32' }, L);
    play(seam, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 300, delay: 200, easing: OUT });
    play(top, [{ transform: 'translateY(-100%)' }, { transform: 'translateY(0)' }], { duration: 460, easing: EVOLVE });
    return play(bot, [{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], { duration: 460, easing: EVOLVE });
  },
  insights(L, c) {
    const rows = window.innerWidth < 700 ? 5 : 6;
    const done: Promise<unknown>[] = [];
    for (let i = 0; i < rows; i++) {
      const row = make('ptx-row', { top: `${(i / rows) * 100}%`, height: `calc(${100 / rows}% + 1px)`, background: c.bg, color: c.ink }, L);
      row.textContent = `${c.label} — `.repeat(8);
      const dir = i % 2 ? 1 : -1;
      done.push(play(row, [{ transform: `translateX(${dir * 105}%)` }, { transform: 'translateX(0)' }], { duration: 420, delay: i * 30, easing: EVOLVE }));
    }
    return Promise.all(done);
  },
  contact(L, c) {
    const line = make('ptx-signal', { background: '#d6b4be' }, L);
    const fill = make('ptx-fill', { background: c.bg }, L);
    play(line, [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 220, easing: OUT });
    return play(fill, [{ clipPath: 'inset(50% 0 50% 0)' }, { clipPath: 'inset(0 0 0 0)' }], { duration: 400, delay: 160, easing: EVOLVE });
  },
  default(L, c) {
    const fill = make('ptx-fill', { background: c.bg }, L);
    for (let i = 0; i < 10; i++) {
      const l = make('ptx-streak', { top: `${10 + i * 8.5}%`, background: `linear-gradient(90deg, transparent, #d6b4be)` }, L);
      play(l, [{ transform: 'translateX(-110%)' }, { transform: 'translateX(120%)' }], { duration: 360, delay: i * 18, easing: 'cubic-bezier(.5,0,.2,1)' });
    }
    return play(fill, [{ clipPath: 'polygon(0 100%, 100% 100%, 100% 100%, 0 100%)' }, { clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 100%)' }], { duration: 440, delay: 40, easing: EVOLVE });
  },
};

/* ── Arrivals: start fully covered in ctx.bg, uncover the destination ── */
const arrivals: Record<Variant, (L: HTMLElement, c: Ctx) => Promise<unknown>> = {
  home(L, c) {
    const fill = make('ptx-fill ptx-centre', { background: c.bg, color: c.ink }, L);
    const e = document.createElement('span');
    e.className = 'ptx-e';
    e.textContent = 'e';
    fill.appendChild(e);
    play(e, [{ transform: 'scale(1)', opacity: 1 }, { transform: 'scale(1.15)', opacity: 1, offset: 0.35 }, { transform: 'scale(60)', opacity: 0 }], { duration: 760, easing: 'cubic-bezier(.7,0,.2,1)' });
    return play(fill, [{ opacity: 1 }, { opacity: 1, offset: 0.45 }, { opacity: 0 }], { duration: 760, easing: 'linear' });
  },
  services(L, c) {
    const n = window.innerWidth < 700 ? 5 : 9;
    const done: Promise<unknown>[] = [];
    for (let i = 0; i < n; i++) {
      const left = `${(i / n) * 100}%`;
      const col = make('ptx-col', { left, width: `calc(${100 / n}% + 1px)`, background: c.bg, transformOrigin: i % 2 ? 'top' : 'bottom' }, L);
      done.push(play(col, [{ transform: 'scaleY(1)' }, { transform: 'scaleY(0)' }], { duration: 560, delay: Math.abs(i - (n - 1) / 2) * 45, easing: EVOLVE }));
      const rule = make('ptx-rule', { left, background: c.ink }, L);
      play(rule, [{ opacity: 0.22 }, { opacity: 0.22, offset: 0.6 }, { opacity: 0 }], { duration: 760 });
    }
    return Promise.all(done);
  },
  work(L, c) {
    const fill = make('ptx-fill', { background: c.bg }, L);
    if (c.img) {
      const pic = make('ptx-pic', { backgroundImage: `url("${c.img}")` }, fill);
      play(pic, [{ transform: 'scale(1.03)' }, { transform: 'scale(1.12)' }], { duration: 700, easing: OUT });
    }
    return play(fill, [{ clipPath: 'inset(0 0 0 0)' }, { clipPath: 'inset(42% 0 42% 0)', offset: 0.55 }, { clipPath: 'inset(50% 0 50% 0)' }], { duration: 720, easing: EVOLVE });
  },
  pricing(L, c) {
    const W = window.innerWidth;
    const glass = make('ptx-glass', {}, L);
    const fill = make('ptx-fill', { background: c.bg }, L);
    play(fill, [{ opacity: 1 }, { opacity: 0 }], { duration: 320, easing: 'linear' });
    const pill = `inset(14px ${W / 2 - 90}px calc(100% - 58px) ${W / 2 - 90}px round 999px)`;
    return play(glass, [{ clipPath: 'inset(0px 0px 0px 0px round 0px)', opacity: 1 }, { clipPath: pill, opacity: 0.9, offset: 0.75 }, { clipPath: pill, opacity: 0 }], { duration: 720, easing: 'cubic-bezier(.6,0,.2,1)' });
  },
  solutions(L, c) {
    const W = window.innerWidth;
    const H = window.innerHeight;
    const fill = make('ptx-fill', { background: c.bg }, L);
    return play(fill, [{ clipPath: `circle(${Math.hypot(W, H)}px at 20% 70%)` }, { clipPath: `circle(0px at 92% 30%)` }], { duration: 680, easing: EVOLVE });
  },
  about(L, c) {
    const top = make('ptx-bar ptx-bar-top', { background: c.bg }, L);
    const bot = make('ptx-bar ptx-bar-bot', { background: c.bg }, L);
    const k = [{ transform: 'translateY(0)' }, { transform: 'translateY(-78%)', offset: 0.4 }, { transform: 'translateY(-78%)', offset: 0.62 }, { transform: 'translateY(-100%)' }];
    play(top, k, { duration: 1000, easing: EVOLVE });
    return play(bot, k.map((f) => ({ ...f, transform: String(f.transform).replace('-', '') })), { duration: 1000, easing: EVOLVE });
  },
  insights(L, c) {
    const rows = window.innerWidth < 700 ? 5 : 6;
    const done: Promise<unknown>[] = [];
    for (let i = 0; i < rows; i++) {
      const row = make('ptx-row', { top: `${(i / rows) * 100}%`, height: `calc(${100 / rows}% + 1px)`, background: c.bg, color: c.ink }, L);
      row.textContent = `${c.label} — `.repeat(8);
      const dir = i % 2 ? -1 : 1;
      done.push(play(row, [{ transform: 'translateX(0)' }, { transform: `translateX(${dir * 105}%)` }], { duration: 560, delay: 40 + i * 35, easing: EVOLVE }));
    }
    return Promise.all(done);
  },
  contact(L, c) {
    const top = make('ptx-bar ptx-bar-top', { background: c.bg, height: '50.5%' }, L);
    const bot = make('ptx-bar ptx-bar-bot', { background: c.bg, height: '50.5%' }, L);
    play(top, [{ transform: 'translateY(0)' }, { transform: 'translateY(-100%)' }], { duration: 620, easing: EVOLVE });
    return play(bot, [{ transform: 'translateY(0)' }, { transform: 'translateY(100%)' }], { duration: 620, easing: EVOLVE });
  },
  default(L, c) {
    const fill = make('ptx-fill', { background: c.bg }, L);
    return play(fill, [{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0 100%)' }, { clipPath: 'polygon(0 0, 100% 0, 100% 0, 0 0)' }], { duration: 560, easing: EVOLVE });
  },
};

const labels: Record<Variant, string> = {
  home: 'evolve.',
  services: 'Services',
  work: 'Work',
  pricing: 'Pricing',
  solutions: 'Solutions',
  about: 'About',
  insights: 'Insights',
  contact: 'Hello',
  default: 'evolve.',
};

/* ── Leaving ── */
let pending: { url: string; timer: number } | null = null;

function go(a: HTMLAnchorElement, e: MouseEvent) {
  const url = new URL(a.href, location.href);
  // Retarget an exit already in flight rather than starting another.
  if (pending) {
    pending.url = url.href;
    return;
  }
  const v = variantFor(url.pathname);
  const bg = coverColour(v);
  const img = v === 'work' ? (a.querySelector('img') ?? a.closest('[data-pt-scope]')?.querySelector('img')) : null;
  const imgRect = img?.getBoundingClientRect();
  const imgVisible = imgRect && imgRect.bottom > 0 && imgRect.top < window.innerHeight;
  const ctx: Ctx = {
    bg,
    ink: coverInk(bg),
    x: e.clientX || window.innerWidth / 2,
    y: e.clientY || window.innerHeight / 2,
    img: imgVisible ? img?.currentSrc || img?.src : undefined,
    imgRect: imgVisible ? imgRect : undefined,
    label: labels[v],
  };
  const L = freshLayer();
  L.dataset.variant = v;
  root.classList.add('pt-leaving');
  window.dispatchEvent(new CustomEvent('evolve:transition', { detail: { variant: v } }));
  const leave = () => {
    if (!pending) return;
    const dest = pending.url;
    window.clearTimeout(pending.timer);
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ v, bg, ink: ctx.ink, img: ctx.img, t: Date.now() }));
    } catch {
      /* storage unavailable: the destination simply arrives without a reveal */
    }
    location.href = dest;
  };
  pending = { url: url.href, timer: window.setTimeout(leave, 900) };
  exits[v](L, ctx).then(leave);
}

function cancel() {
  if (!pending) return;
  window.clearTimeout(pending.timer);
  pending = null;
  root.classList.remove('pt-leaving');
  if (layer) play(layer, [{ opacity: 1 }, { opacity: 0 }], { duration: 220 }).then(clearLayer);
}

/* ── Arriving ── */
function arrive() {
  const p = (window as unknown as { __pt?: { v: Variant; bg: string; ink: string; img?: string } }).__pt;
  if (!p || !root.classList.contains('pt-cover')) return;
  const v = p.v in arrivals ? p.v : 'default';
  const L = freshLayer();
  L.dataset.variant = v;
  const ctx: Ctx = { bg: p.bg, ink: p.ink, x: 0, y: 0, img: p.img, label: labels[v] };
  const run = arrivals[v](L, ctx);
  // The overlay now matches the cover; drop the pre-paint cover and let the page's entrance begin.
  root.classList.add('pt-live');
  window.setTimeout(() => root.classList.remove('pt-cover'), 140);
  run.then(() => {
    clearLayer();
    root.classList.remove('pt-live');
    delete root.dataset.ptIn;
  });
}

/* ── Prefetch on intent, so the destination is ready when the exit ends ── */
const fetched = new Set<string>();
function prefetch(a: HTMLAnchorElement) {
  const href = a.href.split('#')[0]!;
  if (fetched.has(href)) return;
  fetched.add(href);
  const l = document.createElement('link');
  l.rel = 'prefetch';
  l.href = href;
  document.head.appendChild(l);
}

export function initTransitions() {
  // Arrival runs even if the visitor has since switched on reduced motion (the head
  // script won't cover in that case, so nothing happens).
  arrive();
  window.addEventListener('pageshow', (e) => {
    // Restored from the back/forward cache: never show a stale overlay.
    if (e.persisted) {
      pending && window.clearTimeout(pending.timer);
      pending = null;
      clearLayer();
      root.classList.remove('pt-leaving', 'pt-cover', 'pt-live');
    }
  });
  if (reduced()) return;
  document.addEventListener('click', (e) => {
    const a = (e.target as Element | null)?.closest?.('a') as HTMLAnchorElement | null;
    if (!shouldIntercept(e, a) || reduced()) return;
    e.preventDefault();
    go(a, e);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && pending) cancel();
  });
  const intent = (e: Event) => {
    const a = (e.target as Element | null)?.closest?.('a') as HTMLAnchorElement | null;
    if (a && a.origin === location.origin && !a.target) prefetch(a);
  };
  document.addEventListener('pointerover', intent, { passive: true });
  document.addEventListener('focusin', intent);
}
