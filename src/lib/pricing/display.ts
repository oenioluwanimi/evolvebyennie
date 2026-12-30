/** Derived display values — always computed from the catalogue, never hard-coded. */
import { catalogue, itemsByCategory } from '@/data/catalogue';
import type { CurrencyCode } from '@/config/commerce';
import type { Billing, CatalogueItem, CategoryId } from '@/types/catalogue';
import { formatPrice } from './money';

/** Lowest published price in a category for a billing type. */
export function startingPrice(category: CategoryId, billing: Billing, currency: CurrencyCode = 'NGN'): string | null {
  // Headline "from" prices come from packages where they exist, never from per-unit add-ons.
  const eligible = itemsByCategory(category).filter((i) => i.billing === billing && i.price[currency] && i.kind !== 'addon' && !i.quantity);
  const packages = eligible.filter((i) => i.kind === 'package');
  const candidates = packages.length ? packages : eligible;
  if (!candidates.length) return null;
  const min = candidates.reduce((a, b) => (a.price[currency]!.amount <= b.price[currency]!.amount ? a : b));
  return formatPrice({ amount: min.price[currency]!.amount }, currency);
}

export function priceLabel(item: CatalogueItem, currency: CurrencyCode = 'NGN'): string {
  const per = item.quantity && item.quantity.max > 1 ? `per ${item.quantity.unit}` : undefined;
  return formatPrice(item.price[currency], currency, { per });
}

export const billingLabel = (item: CatalogueItem) => (item.billing === 'monthly' ? 'per month' : 'one-time');

export function packagesFor(category: CategoryId) {
  return itemsByCategory(category).filter((i) => i.kind === 'package');
}

export function servicesFor(category: CategoryId) {
  return itemsByCategory(category).filter((i) => i.kind !== 'package');
}

export function itemsByIds(ids: readonly string[]): CatalogueItem[] {
  return ids.map((id) => catalogue.find((i) => i.id === id)).filter((i): i is CatalogueItem => Boolean(i));
}
