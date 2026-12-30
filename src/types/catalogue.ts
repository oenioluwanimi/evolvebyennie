import type { CurrencyCode } from '@/config/commerce';

export type Billing = 'once' | 'monthly';
export type Availability = 'active' | 'consultation' | 'future';
export type Pillar = 'build' | 'grow' | 'manage' | 'advise';

export type CategoryId =
  | 'websites'
  | 'seo'
  | 'branding'
  | 'social'
  | 'email'
  | 'systems'
  | 'care'
  | 'strategy'
  | 'solutions';

/** A price in integer minor units (kobo / cents). */
export interface Price {
  amount: number;
  /** "from ₦…" — the figure is a starting point. */
  from?: boolean;
  /** Top of a published range, e.g. ₦40,000–₦150,000. */
  upTo?: number;
}

/** `null` for a currency means "Request a quote" — never a converted guess. */
export type PriceList = Record<CurrencyCode, Price | null>;

export interface Quantity {
  min: number;
  max: number;
  /** e.g. 'page', 'product', 'article' */
  unit: string;
  default?: number;
}

export interface Requirement {
  /** Satisfied when ANY of these items is selected or included. */
  anyOf: string[];
  /** Also satisfied if the client tells us they already have a website. */
  orExistingWebsite?: boolean;
  message: string;
}

export interface CatalogueItem {
  id: string;
  name: string;
  category: CategoryId;
  kind: 'package' | 'service' | 'addon' | 'bundle';
  billing: Billing;
  price: PriceList;
  summary: string;
  features?: string[];
  /** Items in the same group are mutually exclusive (e.g. website grades). */
  group?: string;
  /** Item ids this item already covers — never charged twice. */
  includes?: string[];
  requires?: Requirement;
  quantity?: Quantity;
  availability: Availability;
  /** Visual emphasis in package comparisons. */
  featured?: boolean;
  note?: string;
}

export interface ServiceCategory {
  id: Exclude<CategoryId, 'solutions'>;
  slug: string;
  pillar: Pillar;
  index: string;
  name: string;
  shortName: string;
  headline: string;
  /** Short italic serif accent used inside the headline. */
  accent: string;
  intro: string;
  metaTitle: string;
  metaDescription: string;
  problems: string[];
  benefits: { title: string; body: string }[];
  process: { title: string; body: string }[];
  faqs: { q: string; a: string }[];
  related: Exclude<CategoryId, 'solutions'>[];
  notes?: string[];
  /** Label for package comparison block. */
  packagesTitle?: string;
}

export interface Pillars {
  id: Pillar;
  name: string;
  line: string;
  /** One sentence for the homepage chapter that tells this discipline's part of the story. */
  story: string;
  /** Caption for the artwork state that represents the discipline. */
  figure: string;
  categories: ServiceCategory['id'][];
}
