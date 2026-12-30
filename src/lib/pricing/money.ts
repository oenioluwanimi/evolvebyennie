import { currencies, type CurrencyCode } from '@/config/commerce';
import type { Price, PriceList } from '@/types/catalogue';

/** Whole naira → kobo. */
export const ngn = (naira: number, opts: Omit<Price, 'amount'> & { upTo?: number } = {}): Price => ({
  ...opts,
  amount: Math.round(naira * 100),
  ...(opts.upTo !== undefined ? { upTo: Math.round(opts.upTo * 100) } : {}),
});

/** Whole dollars → cents. */
export const usd = (dollars: number, opts: Omit<Price, 'amount'> = {}): Price => ({
  ...opts,
  amount: Math.round(dollars * 100),
});

export const prices = (NGN: Price | null, USD: Price | null = null): PriceList => ({ NGN, USD });

const formatters = new Map<CurrencyCode, Intl.NumberFormat>();

export function formatMoney(minor: number, currency: CurrencyCode): string {
  let f = formatters.get(currency);
  if (!f) {
    const c = currencies[currency];
    f = new Intl.NumberFormat(c.locale, {
      style: 'currency',
      currency: c.code,
      maximumFractionDigits: 0,
      minimumFractionDigits: 0,
    });
    formatters.set(currency, f);
  }
  return f.format(minor / currencies[currency].minorUnit);
}

/** Human label for a catalogue price: "from ₦150,000", "₦40,000–₦150,000", "Request a quote". */
export function formatPrice(price: Price | null, currency: CurrencyCode, opts: { per?: string } = {}): string {
  if (!price) return 'Request a quote';
  const base =
    price.upTo !== undefined
      ? `${formatMoney(price.amount, currency)}–${formatMoney(price.upTo, currency)}`
      : formatMoney(price.amount, currency);
  const from = price.from && price.upTo === undefined ? 'from ' : '';
  const per = opts.per ? ` ${opts.per}` : '';
  return `${from}${base}${per}`;
}

export function billingSuffix(billing: 'once' | 'monthly'): string {
  return billing === 'monthly' ? '/ month' : '';
}
