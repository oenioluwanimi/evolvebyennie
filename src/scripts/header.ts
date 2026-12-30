/** Header behaviour: services mega-panel, mobile menu dialog, and scroll-aware visibility. */
export function initHeader() {
  const header = document.querySelector<HTMLElement>('[data-header]');
  if (!header) return;

  /* ── Services panel ── */
  const trigger = header.querySelector<HTMLButtonElement>('[data-services-trigger]');
  const panel = document.getElementById('services-panel');
  let closeTimer: number | undefined;

  const setOpen = (open: boolean, focusFirst = false) => {
    if (!trigger || !panel) return;
    window.clearTimeout(closeTimer);
    trigger.setAttribute('aria-expanded', String(open));
    header.classList.toggle('is-panel-open', open);
    if (open) {
      panel.hidden = false;
      requestAnimationFrame(() => panel.classList.add('is-open'));
      if (focusFirst) panel.querySelector<HTMLElement>('a')?.focus();
    } else {
      panel.classList.remove('is-open');
      closeTimer = window.setTimeout(() => (panel.hidden = true), 380);
    }
  };
  const isOpen = () => trigger?.getAttribute('aria-expanded') === 'true';
  let intent: number | undefined;
  // When hovering has just opened the panel, the click that usually follows confirms it rather
  // than toggling it shut again (which read as the menu flickering closed).
  let hoverOpenedAt = -Infinity;

  trigger?.addEventListener('click', () => {
    window.clearTimeout(intent);
    if (isOpen() && performance.now() - hoverOpenedAt < 700) return;
    setOpen(!isOpen());
  });
  trigger?.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true, true);
    }
  });
  const hoverCapable = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (hoverCapable && trigger && panel) {
    const enter = () => {
      window.clearTimeout(intent);
      intent = window.setTimeout(() => {
        if (!isOpen()) hoverOpenedAt = performance.now();
        setOpen(true);
      }, 90);
    };
    const leave = () => {
      window.clearTimeout(intent);
      intent = window.setTimeout(() => setOpen(false), 220);
    };
    trigger.addEventListener('pointerenter', enter);
    trigger.addEventListener('pointerleave', leave);
    panel.addEventListener('pointerenter', () => window.clearTimeout(intent));
    panel.addEventListener('pointerleave', leave);
  }
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen()) {
      setOpen(false);
      trigger?.focus();
    }
  });
  document.addEventListener('click', (e) => {
    if (isOpen() && !header.contains(e.target as Node) && !panel?.contains(e.target as Node)) setOpen(false);
  });
  panel?.addEventListener('focusout', (e) => {
    const next = e.relatedTarget as Node | null;
    if (next && !panel.contains(next) && next !== trigger) setOpen(false);
  });

  /* ── Mobile menu (native <dialog> gives focus trapping & Escape) ── */
  const menu = document.getElementById('mobile-menu') as HTMLDialogElement | null;
  const menuBtn = header.querySelector<HTMLButtonElement>('[data-menu-open]');
  const openMenu = () => {
    if (!menu) return;
    menu.showModal();
    menuBtn?.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('menu-open');
  };
  const closeMenu = () => {
    if (!menu?.open) return;
    menu.classList.add('is-closing');
    window.setTimeout(() => {
      menu.classList.remove('is-closing');
      menu.close();
    }, 320);
  };
  menuBtn?.addEventListener('click', openMenu);
  menu?.querySelectorAll('[data-menu-close]').forEach((el) => el.addEventListener('click', closeMenu));
  menu?.addEventListener('close', () => {
    menuBtn?.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('menu-open');
  });
  menu?.addEventListener('cancel', (e) => {
    e.preventDefault();
    closeMenu();
  });

  /* ── Hide on scroll down, reveal on scroll up ── */
  let lastY = window.scrollY;
  let ticking = false;
  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle('is-scrolled', y > 24);
    const goingDown = y > lastY + 4;
    const goingUp = y < lastY - 4;
    if (goingDown && y > 320 && !isOpen() && !header.contains(document.activeElement)) header.classList.add('is-hidden');
    else if (goingUp || y < 120) header.classList.remove('is-hidden');
    lastY = y;
    ticking = false;
  };
  window.addEventListener(
    'scroll',
    () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(onScroll);
      }
    },
    { passive: true },
  );
  header.addEventListener('focusin', () => header.classList.remove('is-hidden'));
  onScroll();

  initAdaptiveTone(header);
  initGlassLight(header);
  initNavGlide(header);
}

/**
 * The bar takes its ink from whatever section is beneath it: when that section's colour
 * scheme differs from the page's (an inverse or oxblood band, a project's own palette), the
 * same tone class is mirrored onto the bar so its glass, text and focus colours match.
 */
function initAdaptiveTone(header: HTMLElement) {
  const bar = header.querySelector<HTMLElement>('[data-bar]');
  if (!bar) return;
  let tone = '';
  let queued = false;
  const sample = () => {
    queued = false;
    const r = bar.getBoundingClientRect();
    const y = r.top + r.height / 2;
    const under = document
      .elementsFromPoint(window.innerWidth / 2, y)
      .find((el) => !header.contains(el) && !el.closest('[data-cursor-root], dialog'));
    let next = '';
    if (under) {
      if (under.closest('.tone-signature')) next = 'tone-signature';
      else {
        const scheme = getComputedStyle(under).colorScheme;
        const page = getComputedStyle(document.documentElement).colorScheme;
        if (scheme && scheme !== 'normal' && scheme !== page) next = 'tone-inverse';
      }
    }
    if (next !== tone) {
      if (tone) bar.classList.remove(tone);
      if (next) bar.classList.add(next);
      tone = next;
    }
  };
  const queue = () => {
    if (!queued) {
      queued = true;
      requestAnimationFrame(sample);
    }
  };
  window.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue, { passive: true });
  // Pages announce when an environment changes colour beneath the bar without scrolling.
  window.addEventListener('evolve:tone', queue);
  new MutationObserver(queue).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  sample();
}

/** A soft highlight that follows the pointer across the glass. */
function initGlassLight(header: HTMLElement) {
  const bar = header.querySelector<HTMLElement>('[data-bar]');
  if (!bar || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  bar.addEventListener('pointermove', (e) => {
    const r = bar.getBoundingClientRect();
    bar.style.setProperty('--mx', `${((e.clientX - r.left) / r.width) * 100}%`);
  });
}

/** A glass chip that glides to the hovered link on a damped spring, and back to the current page. */
function initNavGlide(header: HTMLElement) {
  const glide = header.querySelector<HTMLElement>('[data-nav-glide]');
  const nav = glide?.parentElement;
  if (!glide || !nav || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const links = Array.from(nav.querySelectorAll<HTMLElement>('.nav-link'));
  const s = { x: 0, w: 0, vx: 0, vw: 0, tx: 0, tw: 0, y: 0 };
  let raf = 0;
  let placed = false;
  const render = () => {
    glide.style.transform = `translate3d(${s.x}px, ${s.y}px, 0)`;
    glide.style.width = `${s.w}px`;
  };
  const tick = () => {
    raf = 0;
    s.vx = (s.vx + (s.tx - s.x) * 0.16) * 0.72;
    s.vw = (s.vw + (s.tw - s.w) * 0.16) * 0.72;
    s.x += s.vx;
    s.w += s.vw;
    render();
    if (Math.abs(s.tx - s.x) + Math.abs(s.tw - s.w) + Math.abs(s.vx) > 0.3) raf = requestAnimationFrame(tick);
  };
  const target = (el: HTMLElement | undefined) => {
    if (!el) {
      glide.classList.remove('is-on');
      placed = false;
      return;
    }
    const nr = nav.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    s.tx = r.left - nr.left;
    s.tw = r.width;
    s.y = r.top - nr.top + (r.height - glide.offsetHeight) / 2;
    if (!placed || reduce) {
      // First appearance starts in place; it only glides between links.
      s.x = s.tx;
      s.w = s.tw;
      s.vx = s.vw = 0;
      render();
      placed = true;
    }
    glide.classList.add('is-on');
    if (!raf && !reduce) raf = requestAnimationFrame(tick);
  };
  links.forEach((l) => {
    l.addEventListener('pointerenter', () => target(l));
    l.addEventListener('focus', () => target(l));
  });
  nav.addEventListener('pointerleave', () => target(undefined));
  nav.addEventListener('focusout', (e) => {
    if (!nav.contains(e.relatedTarget as Node)) target(undefined);
  });
}
