/**
 * Pricing engine — pure, deterministic and shared by the configurator (client)
 * and the enquiry API (server). The server always recomputes the estimate from
 * item ids, so a tampered client total can never reach the studio as "the price".
 */
import { catalogue, getItem, sellable } from '@/data/catalogue';
import { paymentTerms, type CurrencyCode, type PaymentTerm } from '@/config/commerce';
import type { CatalogueItem, Price } from '@/types/catalogue';

export interface Selection {
  id: string;
  qty?: number;
}

export interface EstimateContext {
  hasExistingWebsite?: boolean;
}

export type LineStatus = 'charged' | 'included' | 'quote';

export interface EstimateLine {
  item: CatalogueItem;
  qty: number;
  status: LineStatus;
  includedBy?: CatalogueItem;
  unitPrice: Price | null;
  /** Minor units for qty × unit price (lower bound when ranged). */
  total: number;
  /** Upper bound for ranged prices; equals total otherwise. */
  totalUpTo: number;
  from: boolean;
}

export interface Totals {
  amount: number;
  upTo: number;
  /** True when any contributing figure is a starting price or range. */
  from: boolean;
  /** True when at least one item needs an individual quotation. */
  hasQuote: boolean;
  count: number;
}

export interface EstimateWarning {
  itemId: string;
  kind: 'requirement' | 'overlap';
  message: string;
}

export interface ScheduleStep {
  label: string;
  percent: number;
  amount: number;
}

export interface Estimate {
  currency: CurrencyCode;
  lines: EstimateLine[];
  oneTime: Totals;
  monthly: Totals;
  firstMonth: Totals;
  warnings: EstimateWarning[];
  paymentTerm: PaymentTerm | null;
  schedule: ScheduleStep[];
}

const emptyTotals = (): Totals => ({ amount: 0, upTo: 0, from: false, hasQuote: false, count: 0 });

function clampQty(item: CatalogueItem, qty: number | undefined): number {
  if (!item.quantity) return 1;
  const q = Math.round(Number.isFinite(qty) ? (qty as number) : (item.quantity.default ?? item.quantity.min));
  return Math.min(item.quantity.max, Math.max(item.quantity.min, q));
}

/**
 * Removes unknown and unavailable ids, de-duplicates, enforces mutually exclusive
 * groups (the most recent choice wins) and clamps quantities.
 */
export function normaliseSelections(selections: readonly Selection[]): Required<Selection>[] {
  const result: Required<Selection>[] = [];
  for (const sel of selections) {
    const item = getItem(sel.id);
    if (!item || !sellable(item)) continue;
    const existing = result.findIndex(
      (r) => r.id === item.id || (item.group !== undefined && getItem(r.id)?.group === item.group),
    );
    if (existing !== -1) result.splice(existing, 1);
    result.push({ id: item.id, qty: clampQty(item, sel.qty) });
  }
  return result;
}

/** UI helper: select or deselect an item, respecting groups. */
export function toggleSelection(selections: readonly Selection[], id: string): Required<Selection>[] {
  const current = normaliseSelections(selections);
  if (current.some((s) => s.id === id)) return current.filter((s) => s.id !== id);
  return normaliseSelections([...current, { id }]);
}

export function setQuantity(selections: readonly Selection[], id: string, qty: number): Required<Selection>[] {
  return normaliseSelections(selections.map((s) => (s.id === id ? { id, qty } : s)));
}

/** Maps every item id covered by a selected item's `includes` (transitively) to the item that covers it. */
function buildCoverage(selected: CatalogueItem[]): Map<string, CatalogueItem> {
  const coverage = new Map<string, CatalogueItem>();
  // Larger packages claim coverage first so the most specific "included in" label wins.
  const ordered = [...selected].sort((a, b) => (b.includes?.length ?? 0) - (a.includes?.length ?? 0));
  for (const owner of ordered) {
    const stack = [...(owner.includes ?? [])];
    const seen = new Set<string>();
    while (stack.length) {
      const id = stack.pop()!;
      if (seen.has(id) || id === owner.id) continue;
      seen.add(id);
      if (!coverage.has(id)) coverage.set(id, owner);
      const child = getItem(id);
      if (child?.includes) stack.push(...child.includes);
    }
  }
  return coverage;
}

function addTo(t: Totals, line: EstimateLine) {
  t.count += 1;
  if (line.status === 'quote') {
    t.hasQuote = true;
    return;
  }
  t.amount += line.total;
  t.upTo += line.totalUpTo;
  if (line.from) t.from = true;
}

function decidePaymentTerm(lines: EstimateLine[]): PaymentTerm | null {
  const once = lines.filter((l) => l.item.billing === 'once' && l.status !== 'included');
  if (!once.length) return null;
  const ids = new Set(once.map((l) => l.item.id));
  const pick = (id: PaymentTerm['id']) => paymentTerms.find((p) => p.id === id) ?? null;
  if (ids.has('web-custom')) return pick('custom');
  const websiteProject = once.some(
    (l) => l.item.group === 'website-grade' || l.item.group === 'launch-bundle' || l.item.id === 'web-redesign',
  );
  return pick(websiteProject ? 'website' : 'small');
}

function buildSchedule(term: PaymentTerm | null, oneTimeAmount: number): ScheduleStep[] {
  if (!term?.split || oneTimeAmount <= 0) return [];
  const labels: Record<number, string[]> = {
    1: ['Before work begins'],
    2: ['To begin', 'Before launch'],
    3: ['To begin', 'At agreed milestone', 'Before handover'],
  };
  const names = labels[term.split.length] ?? term.split.map((_, i) => `Instalment ${i + 1}`);
  let allocated = 0;
  return term.split.map((percent, i) => {
    const isLast = i === term.split!.length - 1;
    // Round each instalment to whole currency units; the last absorbs any remainder.
    const amount = isLast ? oneTimeAmount - allocated : Math.round((oneTimeAmount * percent) / 100 / 100) * 100;
    allocated += amount;
    return { label: names[i] ?? `Instalment ${i + 1}`, percent, amount };
  });
}

export function estimate(
  selections: readonly Selection[],
  currency: CurrencyCode,
  context: EstimateContext = {},
): Estimate {
  const normalised = normaliseSelections(selections);
  const selectedItems = normalised.map((s) => getItem(s.id)!);
  const coverage = buildCoverage(selectedItems);
  const present = new Set([...normalised.map((s) => s.id), ...coverage.keys()]);

  const lines: EstimateLine[] = normalised.map(({ id, qty }) => {
    const item = getItem(id)!;
    const coveredBy = coverage.get(id);
    const unitPrice = item.price[currency];
    if (coveredBy) {
      return { item, qty, status: 'included', includedBy: coveredBy, unitPrice, total: 0, totalUpTo: 0, from: false };
    }
    if (!unitPrice) {
      return { item, qty, status: 'quote', unitPrice: null, total: 0, totalUpTo: 0, from: false };
    }
    const total = unitPrice.amount * qty;
    const totalUpTo = (unitPrice.upTo ?? unitPrice.amount) * qty;
    return {
      item,
      qty,
      status: 'charged',
      unitPrice,
      total,
      totalUpTo,
      from: Boolean(unitPrice.from) || unitPrice.upTo !== undefined,
    };
  });

  const oneTime = emptyTotals();
  const monthly = emptyTotals();
  for (const line of lines) addTo(line.item.billing === 'monthly' ? monthly : oneTime, line);

  const firstMonth: Totals = {
    amount: oneTime.amount + monthly.amount,
    upTo: oneTime.upTo + monthly.upTo,
    from: oneTime.from || monthly.from,
    hasQuote: oneTime.hasQuote || monthly.hasQuote,
    count: oneTime.count + monthly.count,
  };

  const warnings: EstimateWarning[] = [];
  for (const line of lines) {
    const req = line.item.requires;
    if (req && line.status !== 'included') {
      const satisfied = req.anyOf.some((id) => present.has(id)) || (req.orExistingWebsite && context.hasExistingWebsite);
      if (!satisfied) warnings.push({ itemId: line.item.id, kind: 'requirement', message: req.message });
    }
    if (line.status === 'charged' && line.item.group) {
      for (const [coveredId, owner] of coverage) {
        if (coveredId === line.item.id) continue;
        if (getItem(coveredId)?.group === line.item.group && owner.id !== line.item.id) {
          warnings.push({
            itemId: line.item.id,
            kind: 'overlap',
            message: `${owner.name} already includes ${getItem(coveredId)!.name}. We will quote the upgrade difference rather than charge for both.`,
          });
          break;
        }
      }
    }
  }

  const paymentTerm = decidePaymentTerm(lines);
  return {
    currency,
    lines,
    oneTime,
    monthly,
    firstMonth,
    warnings,
    paymentTerm,
    schedule: currency === 'NGN' || !oneTime.hasQuote ? buildSchedule(paymentTerm, oneTime.amount) : [],
  };
}

/** Every sellable id, for validation. */
export const sellableIds: ReadonlySet<string> = new Set(catalogue.filter(sellable).map((i) => i.id));
