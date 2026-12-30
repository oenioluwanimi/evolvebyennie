import { describe, expect, it } from 'vitest';
import { estimate, normaliseSelections, toggleSelection, setQuantity } from '@/lib/pricing/engine';
import { catalogue, getItem } from '@/data/catalogue';
import { formatMoney, formatPrice } from '@/lib/pricing/money';
import { estimateToText, totalLabel } from '@/lib/pricing/summary';

const N = (naira: number) => naira * 100;

describe('catalogue integrity', () => {
  it('has unique ids', () => {
    const ids = catalogue.map((i) => i.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('only references existing items in includes and requirements', () => {
    for (const item of catalogue) {
      for (const id of item.includes ?? []) expect(getItem(id), `${item.id} includes ${id}`).toBeDefined();
      for (const id of item.requires?.anyOf ?? []) expect(getItem(id), `${item.id} requires ${id}`).toBeDefined();
    }
  });
  it('stores money as integer minor units', () => {
    for (const item of catalogue) {
      for (const p of Object.values(item.price)) {
        if (!p) continue;
        expect(Number.isInteger(p.amount)).toBe(true);
        if (p.upTo !== undefined) expect(Number.isInteger(p.upTo)).toBe(true);
      }
    }
  });
  it('matches the published brief prices', () => {
    expect(getItem('web-essential')!.price.NGN!.amount).toBe(N(150_000));
    expect(getItem('web-premium')!.price.USD!.amount).toBe(1_500_00);
    expect(getItem('seo-authority')!.price.NGN!.amount).toBe(N(300_000));
    expect(getItem('email-growth')!.price.USD).toBeNull();
  });
});

describe('selection rules', () => {
  it('keeps only one item per exclusive group (latest wins)', () => {
    const s = normaliseSelections([{ id: 'web-essential' }, { id: 'web-premium' }]);
    expect(s.map((x) => x.id)).toEqual(['web-premium']);
  });
  it('drops unknown and future-only services', () => {
    const s = normaliseSelections([{ id: 'nope' }, { id: 'future-cro' }, { id: 'seo-audit' }]);
    expect(s.map((x) => x.id)).toEqual(['seo-audit']);
  });
  it('toggles on and off', () => {
    let s = toggleSelection([], 'care-business');
    expect(s).toHaveLength(1);
    s = toggleSelection(s, 'care-premium');
    expect(s.map((x) => x.id)).toEqual(['care-premium']);
    s = toggleSelection(s, 'care-premium');
    expect(s).toHaveLength(0);
  });
  it('clamps quantities', () => {
    const s = setQuantity([{ id: 'addon-page', qty: 1 }], 'addon-page', 999);
    expect(s[0]!.qty).toBe(30);
    expect(normaliseSelections([{ id: 'addon-page', qty: -4 }])[0]!.qty).toBe(1);
  });
});

describe('estimate', () => {
  it('separates one-time from monthly and sums the first month', () => {
    const e = estimate([{ id: 'web-professional' }, { id: 'care-business' }], 'NGN');
    expect(e.oneTime.amount).toBe(N(300_000));
    expect(e.monthly.amount).toBe(N(50_000));
    expect(e.firstMonth.amount).toBe(N(350_000));
  });
  it('multiplies quantities', () => {
    const e = estimate([{ id: 'web-essential' }, { id: 'addon-page', qty: 3 }], 'NGN');
    expect(e.oneTime.amount).toBe(N(150_000 + 75_000));
  });
  it('never double-charges items already included in a package', () => {
    const e = estimate([{ id: 'brand-professional' }, { id: 'brand-logo' }, { id: 'design-card' }], 'NGN');
    expect(e.oneTime.amount).toBe(N(250_000));
    const logo = e.lines.find((l) => l.item.id === 'brand-logo')!;
    expect(logo.status).toBe('included');
    expect(logo.includedBy?.id).toBe('brand-professional');
  });
  it('resolves inclusion transitively through bundles', () => {
    const e = estimate([{ id: 'sol-launch' }, { id: 'brand-logo' }], 'NGN');
    expect(e.lines.find((l) => l.item.id === 'brand-logo')!.status).toBe('included');
    expect(e.oneTime.amount).toBe(N(450_000));
    expect(e.oneTime.from).toBe(true);
  });
  it('shows quote-only items without inventing a price', () => {
    const e = estimate([{ id: 'email-growth' }], 'USD');
    expect(e.monthly.hasQuote).toBe(true);
    expect(e.monthly.amount).toBe(0);
    expect(totalLabel(e.monthly, 'USD')).toBe('By quotation');
  });
  it('uses the independent international price list', () => {
    const e = estimate([{ id: 'web-professional' }, { id: 'seo-local' }], 'USD');
    expect(e.oneTime.amount).toBe(750_00);
    expect(e.monthly.amount).toBe(200_00);
  });
  it('carries ranged monthly prices', () => {
    const e = estimate([{ id: 'sys-support' }], 'NGN');
    expect(e.monthly.amount).toBe(N(40_000));
    expect(e.monthly.upTo).toBe(N(150_000));
    expect(totalLabel(e.monthly, 'NGN')).toBe('₦40,000–₦150,000');
  });
  it('warns when a dependency is missing, unless the client has a website', () => {
    const missing = estimate([{ id: 'addon-booking' }], 'NGN');
    expect(missing.warnings.some((w) => w.kind === 'requirement')).toBe(true);
    const ok = estimate([{ id: 'addon-booking' }], 'NGN', { hasExistingWebsite: true });
    expect(ok.warnings).toHaveLength(0);
    const viaBundle = estimate([{ id: 'sol-ecommerce' }, { id: 'addon-products', qty: 20 }], 'NGN');
    expect(viaBundle.warnings).toHaveLength(0);
  });
  it('flags overlap when upgrading an item a bundle already includes', () => {
    const e = estimate([{ id: 'sol-launch' }, { id: 'web-premium' }], 'NGN');
    expect(e.warnings.some((w) => w.kind === 'overlap' && w.itemId === 'web-premium')).toBe(true);
  });
  it('applies the correct payment schedule', () => {
    const website = estimate([{ id: 'web-professional' }], 'NGN');
    expect(website.paymentTerm?.id).toBe('website');
    expect(website.schedule.map((s) => s.amount)).toEqual([N(180_000), N(120_000)]);
    const custom = estimate([{ id: 'web-custom' }], 'NGN');
    expect(custom.schedule.map((s) => s.percent)).toEqual([50, 30, 20]);
    expect(custom.schedule.reduce((a, s) => a + s.amount, 0)).toBe(N(1_200_000));
    const small = estimate([{ id: 'brand-logo' }], 'NGN');
    expect(small.paymentTerm?.id).toBe('small');
    expect(estimate([{ id: 'care-business' }], 'NGN').paymentTerm).toBeNull();
  });
  it('produces a readable text summary', () => {
    const txt = estimateToText(estimate([{ id: 'web-premium' }, { id: 'seo-growth' }], 'NGN'));
    expect(txt).toContain('Premium Business Website');
    expect(txt).toContain('₦700,000');
  });
});

describe('money formatting', () => {
  it('formats naira and dollars without decimals', () => {
    expect(formatMoney(N(150_000), 'NGN')).toBe('₦150,000');
    expect(formatMoney(1_500_00, 'USD')).toBe('$1,500');
  });
  it('labels starting prices, ranges and quotes', () => {
    expect(formatPrice(getItem('web-ecommerce')!.price.NGN, 'NGN')).toBe('from ₦450,000');
    expect(formatPrice(null, 'USD')).toBe('Request a quote');
  });
});
