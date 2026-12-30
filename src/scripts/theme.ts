/** Theme preference: persisted, system-aware, with a circular reveal transition. */
export type ThemePref = 'dark' | 'light' | 'system';
export type Theme = 'dark' | 'light';

export const THEME_KEY = 'eve-theme';
export const THEME_EVENT = 'evolve:theme';

const media = () => window.matchMedia('(prefers-color-scheme: light)');

export function getPref(): ThemePref {
  try {
    const v = localStorage.getItem(THEME_KEY);
    if (v === 'dark' || v === 'light' || v === 'system') return v;
  } catch {
    /* storage unavailable */
  }
  return 'dark'; // brand default: the cinematic dark opening
}

export const resolveTheme = (pref: ThemePref): Theme => (pref === 'system' ? (media().matches ? 'light' : 'dark') : pref);

export const currentTheme = (): Theme => (document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');

function commit(pref: ThemePref) {
  const root = document.documentElement;
  const theme = resolveTheme(pref);
  root.dataset.theme = theme;
  root.dataset.themePref = pref;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#F5F1E8' : '#111113');
  window.dispatchEvent(new CustomEvent(THEME_EVENT, { detail: { theme, pref } }));
  syncControls();
}

export function setTheme(pref: ThemePref, origin?: { x: number; y: number }) {
  try {
    localStorage.setItem(THEME_KEY, pref);
  } catch {
    /* ignore */
  }
  const root = document.documentElement;
  const changes = resolveTheme(pref) !== currentTheme();
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!changes || reduced || !('startViewTransition' in document)) {
    commit(pref);
    return;
  }
  const x = origin?.x ?? window.innerWidth - 80;
  const y = origin?.y ?? 40;
  root.style.setProperty('--vt-x', `${x}px`);
  root.style.setProperty('--vt-y', `${y}px`);
  root.classList.add('theme-transition');
  const vt = document.startViewTransition(() => commit(pref));
  vt.finished.finally(() => root.classList.remove('theme-transition'));
}

export function toggleTheme(origin?: { x: number; y: number }) {
  setTheme(currentTheme() === 'dark' ? 'light' : 'dark', origin);
}

function syncControls() {
  const theme = currentTheme();
  const pref = document.documentElement.dataset.themePref ?? 'dark';
  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((btn) => {
    const next = theme === 'dark' ? 'light' : 'dark';
    btn.setAttribute('aria-label', `Switch to ${next} theme`);
    btn.dataset.current = theme;
  });
  document.querySelectorAll<HTMLButtonElement>('[data-theme-set]').forEach((btn) => {
    btn.setAttribute('aria-pressed', String(btn.dataset.themeSet === pref));
  });
}

export function initThemeControls() {
  document.addEventListener('click', (e) => {
    const target = e.target as Element | null;
    const toggle = target?.closest<HTMLElement>('[data-theme-toggle]');
    if (toggle) {
      const r = toggle.getBoundingClientRect();
      toggleTheme({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
      return;
    }
    const set = target?.closest<HTMLElement>('[data-theme-set]');
    if (set) {
      const r = set.getBoundingClientRect();
      setTheme(set.dataset.themeSet as ThemePref, { x: r.left + r.width / 2, y: r.top + r.height / 2 });
    }
  });
  media().addEventListener('change', () => {
    if (getPref() === 'system') commit('system');
  });
  syncControls();
}
