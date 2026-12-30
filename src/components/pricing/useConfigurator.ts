import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { estimate, normaliseSelections, setQuantity, toggleSelection, type Selection } from '@/lib/pricing/engine';
import { getItem } from '@/data/catalogue';
import { goals as goalList } from '@/data/studio';
import type { CurrencyCode } from '@/config/commerce';

const STORAGE_KEY = 'eve-configurator-v1';

export interface ConfigState {
  selections: Required<Selection>[];
  currency: CurrencyCode;
  goals: string[];
  hasWebsite: boolean;
}

const empty: ConfigState = { selections: [], currency: 'NGN', goals: [], hasWebsite: false };

function load(): ConfigState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return empty;
    const v = JSON.parse(raw) as Partial<ConfigState>;
    return {
      selections: normaliseSelections(Array.isArray(v.selections) ? v.selections : []),
      currency: v.currency === 'USD' ? 'USD' : 'NGN',
      goals: Array.isArray(v.goals) ? v.goals.filter((g) => goalList.some((x) => x.id === g)) : [],
      hasWebsite: Boolean(v.hasWebsite),
    };
  } catch {
    return empty;
  }
}

/** Applies ?add=, ?items=, ?goal=, ?currency= from links elsewhere on the site. Returns true if anything changed. */
function applyUrl(state: ConfigState): { state: ConfigState; changed: boolean; jumpToReview: boolean } {
  const params = new URLSearchParams(window.location.search);
  let next = state;
  let changed = false;
  const add = [params.get('add'), ...(params.get('items')?.split(',') ?? [])].filter((x): x is string => Boolean(x));
  for (const id of add) {
    if (getItem(id) && !next.selections.some((s) => s.id === id)) {
      next = { ...next, selections: normaliseSelections([...next.selections, { id }]) };
      changed = true;
    }
  }
  const goal = params.get('goal');
  if (goal && goalList.some((g) => g.id === goal) && !next.goals.includes(goal)) {
    next = { ...next, goals: [...next.goals, goal] };
    changed = true;
  }
  const currency = params.get('currency');
  if (currency === 'USD' || currency === 'NGN') {
    next = { ...next, currency };
    changed = true;
  }
  if ([...params.keys()].length) {
    const url = new URL(window.location.href);
    url.search = '';
    window.history.replaceState(null, '', url.toString());
  }
  return { state: next, changed, jumpToReview: params.get('review') === '1' };
}

export function useConfigurator() {
  const [state, setState] = useState<ConfigState>(empty);
  const [hydrated, setHydrated] = useState(false);
  const [lastAdded, setLastAdded] = useState<string | null>(null);
  const urlResult = useRef<{ changed: boolean; jumpToReview: boolean }>({ changed: false, jumpToReview: false });

  useEffect(() => {
    const { state: s, changed, jumpToReview } = applyUrl(load());
    urlResult.current = { changed, jumpToReview };
    setState(s);
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage may be unavailable */
    }
  }, [state, hydrated]);

  const result = useMemo(() => estimate(state.selections, state.currency, { hasExistingWebsite: state.hasWebsite }), [state]);

  const recommended = useMemo(() => {
    const set = new Set<string>();
    for (const g of goalList) if (state.goals.includes(g.id)) g.recommend.forEach((id) => set.add(id));
    return set;
  }, [state.goals]);

  const toggle = useCallback((id: string) => {
    setState((s) => {
      const selected = s.selections.some((x) => x.id === id);
      setLastAdded(selected ? null : id);
      return { ...s, selections: toggleSelection(s.selections, id) };
    });
  }, []);

  /** Clear an exclusive group ("none" option). */
  const clearGroup = useCallback((group: string) => {
    setState((s) => ({ ...s, selections: s.selections.filter((x) => getItem(x.id)?.group !== group) }));
  }, []);

  const qty = useCallback((id: string, q: number) => setState((s) => ({ ...s, selections: setQuantity(s.selections, id, q) })), []);
  const setCurrency = useCallback((currency: CurrencyCode) => setState((s) => ({ ...s, currency })), []);
  const toggleGoal = useCallback((id: string) => setState((s) => ({ ...s, goals: s.goals.includes(id) ? s.goals.filter((g) => g !== id) : [...s.goals, id] })), []);
  const setHasWebsite = useCallback((hasWebsite: boolean) => setState((s) => ({ ...s, hasWebsite })), []);
  const reset = useCallback(() => setState({ ...empty, currency: state.currency }), [state.currency]);

  return { state, result, recommended, hydrated, lastAdded, urlResult, toggle, clearGroup, qty, setCurrency, toggleGoal, setHasWebsite, reset };
}

export type Configurator = ReturnType<typeof useConfigurator>;
