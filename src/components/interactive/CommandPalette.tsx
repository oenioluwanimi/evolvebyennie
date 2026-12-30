import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { animated, useSpring } from '@react-spring/web';
import { reactSprings } from '@/config/motion';
import type { PaletteEntry } from '@/lib/search';
import './command-palette.css';

interface Props {
  entries: PaletteEntry[];
}

interface Action {
  title: string;
  group: 'Actions';
  run: () => void;
  hint?: string;
}

type Result = (PaletteEntry & { run?: undefined }) | Action;

function score(query: string, text: string): number {
  const q = query.toLowerCase().trim();
  const t = text.toLowerCase();
  if (!q) return 1;
  if (t.startsWith(q)) return 3;
  if (t.includes(` ${q}`)) return 2.5;
  if (t.includes(q)) return 2;
  // subsequence match, e.g. "seo nig" → "SEO Services in Nigeria"
  const words = q.split(/\s+/);
  return words.every((w) => t.includes(w)) ? 1.5 : 0;
}

export default function CommandPalette({ entries }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const listId = useId();
  const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const actions: Action[] = useMemo(
    () => [
      {
        title: 'Switch colour theme',
        group: 'Actions',
        hint: 'Light / dark',
        run: () => document.querySelector<HTMLButtonElement>('[data-theme-toggle]')?.click(),
      },
      {
        title: 'Copy link to this page',
        group: 'Actions',
        run: () => void navigator.clipboard?.writeText(window.location.href),
      },
    ],
    [],
  );

  const results: Result[] = useMemo(() => {
    const pool: Result[] = [...entries, ...actions];
    if (!query.trim()) return pool.filter((e) => e.group === 'Pages' || e.group === 'Actions').slice(0, 12);
    return pool
      .map((e) => ({ e, s: Math.max(score(query, e.title) * 1.2, score(query, `${'keywords' in e ? (e.keywords ?? '') : ''} ${e.hint ?? ''} ${e.group}`)) }))
      .filter((r) => r.s > 0)
      .sort((a, b) => b.s - a.s)
      .slice(0, 14)
      .map((r) => r.e);
  }, [entries, actions, query]);

  const show = useCallback(() => {
    const d = dialogRef.current;
    if (!d || d.open) return;
    setQuery('');
    setActive(0);
    d.showModal();
    setOpen(true);
    document.dispatchEvent(new CustomEvent('evolve:dialog'));
  }, []);

  // The search field only exists once the open state has rendered: focus it then, not on the
  // next frame, which can arrive first (as when a request queued before hydration opens it).
  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const hide = useCallback(() => {
    dialogRef.current?.close();
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        dialogRef.current?.open ? hide() : show();
      }
    };
    const onClick = (e: MouseEvent) => {
      if ((e.target as Element | null)?.closest?.('[data-palette-open]')) show();
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('click', onClick);
    // Requests made before hydration (see scripts/app.ts) are honoured now.
    const w = window as Window & { __paletteQueued?: boolean; __paletteReady?: boolean };
    w.__paletteReady = true;
    const onQueued = () => {
      if (!w.__paletteQueued) return;
      w.__paletteQueued = false;
      show();
    };
    onQueued();
    window.addEventListener('evolve:palette-queued', onQueued);
    return () => {
      w.__paletteReady = false;
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('click', onClick);
      window.removeEventListener('evolve:palette-queued', onQueued);
    };
  }, [show, hide]);

  useEffect(() => setActive(0), [query]);

  // Spring-driven selection marker
  const [marker, api] = useSpring(() => ({ y: 0, h: 52, config: reactSprings.snappy }));
  useEffect(() => {
    const el = listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`);
    if (!el) return;
    api.start({ y: el.offsetTop, h: el.offsetHeight, immediate: reduced });
    el.scrollIntoView({ block: 'nearest' });
  }, [active, results, api, reduced]);

  const choose = (r: Result | undefined) => {
    if (!r) return;
    hide();
    if (r.run) r.run();
    else window.location.href = r.href;
  };

  const onInputKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((a) => Math.min(results.length - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      choose(results[active]);
    } else if (e.key === 'Home') {
      setActive(0);
    } else if (e.key === 'End') {
      setActive(results.length - 1);
    }
  };

  let lastGroup = '';
  return (
    <dialog
      ref={dialogRef}
      className="cp glass glass-strong"
      aria-label="Search the site"
      onClose={() => {
        setOpen(false);
        document.dispatchEvent(new CustomEvent('evolve:dialog'));
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) hide();
      }}
    >
      {open && (
        <div className="cp-inner">
          <div className="cp-search">
            <svg viewBox="0 0 24 24" aria-hidden="true" className="cp-ico">
              <path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm9 2-4.2-4.2" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
            </svg>
            <input
              ref={inputRef}
              className="cp-input"
              type="text"
              role="combobox"
              aria-expanded="true"
              aria-controls={listId}
              aria-activedescendant={results[active] ? `${listId}-${active}` : undefined}
              aria-autocomplete="list"
              placeholder="Search services, pages, articles…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={onInputKey}
              autoComplete="off"
              spellCheck={false}
            />
            <button type="button" className="cp-esc" onClick={hide}>
              Esc
            </button>
          </div>
          <div className="cp-body" data-lenis-prevent>
            {results.length === 0 ? (
              <div className="cp-empty">
                <p className="serif">Nothing matches “{query}”.</p>
                <p>
                  Try a service such as “SEO” or “branding”, or <a href="/start-a-project">tell us what you need</a>.
                </p>
              </div>
            ) : (
              <ul ref={listRef} id={listId} role="listbox" aria-label="Results" className="cp-list">
                <animated.li aria-hidden="true" className="cp-marker" style={{ transform: marker.y.to((y) => `translateY(${y}px)`), height: marker.h }} />
                {results.map((r, i) => {
                  const heading = r.group !== lastGroup ? r.group : null;
                  lastGroup = r.group;
                  return (
                    <li
                      key={`${r.group}-${r.title}`}
                      id={`${listId}-${i}`}
                      role="option"
                      aria-selected={i === active}
                      data-index={i}
                      className="cp-item"
                      onMouseMove={() => i !== active && setActive(i)}
                      onClick={() => choose(r)}
                    >
                      {heading && <span className="cp-group">{heading}</span>}
                      <span className="cp-title">{r.title}</span>
                      {r.hint && <span className="cp-hint">{r.hint}</span>}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          <div className="cp-foot" aria-hidden="true">
            <span><kbd>↑</kbd><kbd>↓</kbd> navigate</span>
            <span><kbd>↵</kbd> open</span>
            <span><kbd>Esc</kbd> close</span>
          </div>
        </div>
      )}
    </dialog>
  );
}
