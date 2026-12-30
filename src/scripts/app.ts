/** Global client entry — tiny and synchronous; heavier modules are imported on demand. */
import { initThemeControls } from './theme';
import { initHeader } from './header';
import { initTransitions } from './transition';
import { initSound } from './sound';

initThemeControls();
initHeader();
queuePaletteRequests();
initTransitions();
initSound();

const root = document.documentElement;
const fine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

if (root.classList.contains('motion-ok')) {
  import('./velocity').then((m) => m.velocity.start());
  import('./motion')
    .then((m) => m.initMotion())
    .catch(() => root.classList.add('motion-ready'));
} else {
  root.classList.add('motion-ready');
}

if (document.querySelector('canvas[data-art]')) {
  import('./art/mount').then((m) => {
    m.mountArt();
    m.watchTheme();
  });
}

if (fine) {
  const start = () => import('./cursor').then((m) => m.initCursor());
  'requestIdleCallback' in window ? window.requestIdleCallback(start, { timeout: 1500 }) : setTimeout(start, 300);
}

/* Live studio clock (Lagos) */
const clocks = document.querySelectorAll<HTMLElement>('[data-studio-clock]');
if (clocks.length) {
  const fmt = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Lagos' });
  const tick = () => clocks.forEach((c) => (c.textContent = fmt.format(new Date())));
  tick();
  setInterval(tick, 20_000);
}

/* Accessible copy-to-clipboard: <button data-copy="text" data-copy-label="Copied"> */
document.addEventListener('click', async (e) => {
  const btn = (e.target as Element | null)?.closest<HTMLButtonElement>('[data-copy]');
  if (!btn) return;
  try {
    await navigator.clipboard.writeText(btn.dataset.copy ?? '');
    const status = btn.querySelector('[data-copy-status]') ?? btn;
    const prev = status.textContent;
    status.textContent = btn.dataset.copyLabel ?? 'Copied';
    setTimeout(() => (status.textContent = prev), 1800);
  } catch {
    /* clipboard unavailable — the text remains visible for manual copy */
  }
});

/* Easter egg: type "evolve" anywhere outside a form field. Kinetic scenes answer with a burst. */
let typed = '';
document.addEventListener('keydown', (e) => {
  if ((e.target as Element | null)?.closest('input, textarea, select, [contenteditable]') || e.key.length !== 1) return;
  typed = (typed + e.key.toLowerCase()).slice(-6);
  if (typed === 'evolve') {
    typed = '';
    window.dispatchEvent(new CustomEvent('evolve:egg'));
  }
});

/**
 * The search palette hydrates once the browser is idle (with a deadline). A visitor who presses
 * Ctrl/Cmd+K or the search button before then is not ignored: the request is remembered and the
 * palette opens the moment it is ready (CommandPalette reads window.__paletteQueued).
 */
function queuePaletteRequests() {
  const w = window as Window & { __paletteQueued?: boolean; __paletteReady?: boolean };
  const want = () => {
    w.__paletteQueued = true;
    window.dispatchEvent(new CustomEvent('evolve:palette-queued'));
  };
  window.addEventListener('keydown', (e) => {
    if (w.__paletteReady) return;
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      want();
    }
  });
  document.addEventListener('click', (e) => {
    if (!w.__paletteReady && (e.target as Element | null)?.closest?.('[data-palette-open]')) want();
  });
}
