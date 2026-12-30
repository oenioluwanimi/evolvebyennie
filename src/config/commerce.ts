/**
 * Commercial policies — payment terms, exclusions and disclaimers.
 * These are DRAFTS for owner review. They are rendered on /pricing, /terms,
 * the configurator summary and exported estimates.
 */

export const currencies = {
  NGN: { code: 'NGN', label: 'Nigeria', shortLabel: '₦ NGN', locale: 'en-NG', minorUnit: 100 },
  USD: { code: 'USD', label: 'International', shortLabel: '$ USD', locale: 'en-US', minorUnit: 100 },
} as const;

export type CurrencyCode = keyof typeof currencies;
export const defaultCurrency: CurrencyCode = 'NGN';

export interface PaymentTerm {
  id: 'small' | 'website' | 'custom' | 'retainer' | 'seo' | 'third-party' | 'revisions';
  title: string;
  detail: string;
  /** Instalment split as percentages, when the term has one. */
  split?: readonly number[];
}

export const paymentTerms: readonly PaymentTerm[] = [
  { id: 'small', title: 'Small one-time services', detail: 'Paid in full before work begins.', split: [100] },
  { id: 'website', title: 'Standard website projects', detail: '60% to begin, 40% before launch.', split: [60, 40] },
  {
    id: 'custom',
    title: 'Large custom projects',
    detail: '50% to begin, 30% at an agreed milestone and 20% before handover.',
    split: [50, 30, 20],
  },
  { id: 'retainer', title: 'Monthly retainers', detail: 'Paid before the start of each service month.' },
  { id: 'seo', title: 'SEO retainers', detail: 'An initial three-month commitment is proposed, as search work compounds slowly.' },
  { id: 'third-party', title: 'Third-party expenses', detail: 'Paid separately and upfront, directly to the provider where possible.' },
  { id: 'revisions', title: 'Additional revisions & out-of-scope work', detail: 'Quoted separately before any work begins.' },
];

/** One-time totals at or above this (in NGN minor units) are treated as a "large" project when no website grade decides it. */
export const smallServiceThreshold = 150_000_00;

export const exclusions: readonly string[] = [
  'Domain registration and renewal',
  'Hosting and server costs',
  'Advertising spend (Meta, Google and similar)',
  'Software and platform subscriptions',
  'Payment gateway, messaging and API usage fees',
  'Stock photography, fonts and physical content production',
  'Applicable taxes',
];

export const pricingDisclaimer =
  'All figures are starting prices and non-binding estimates. Your final quotation is confirmed in writing after a short discovery conversation.';

export const outcomeDisclaimer =
  'We commit to careful, accountable work — not to guaranteed rankings, revenue or follower counts. No ethical studio can promise those.';
