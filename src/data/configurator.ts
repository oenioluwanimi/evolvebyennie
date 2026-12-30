/** Configurator journey — order and copy of steps. Items come from the catalogue. */
import type { CategoryId } from '@/types/catalogue';

export interface ConfigStep {
  id: string;
  title: string;
  intro: string;
  kind: 'goals' | 'items' | 'review';
  category?: CategoryId;
  /** Label for the "none" option of exclusive groups in this step. */
  noneLabel?: Record<string, string>;
}

export const configSteps: ConfigStep[] = [
  { id: 'goals', kind: 'goals', title: 'Your goals', intro: 'Tell us what you want to achieve. We will mark the services most relevant to you — you remain free to choose anything.' },
  {
    id: 'website',
    kind: 'items',
    category: 'websites',
    title: 'Website',
    intro: 'Choose a website grade, or continue without one. Add-ons can extend any grade — or a site you already have.',
    noneLabel: { 'website-grade': 'No new website for now' },
  },
  {
    id: 'brand',
    kind: 'items',
    category: 'branding',
    title: 'Brand & creative',
    intro: 'Identity packages, individual designs and monthly creative support.',
    noneLabel: { 'brand-package': 'No brand package', 'creative-subscription': 'No creative subscription' },
  },
  { id: 'seo', kind: 'items', category: 'seo', title: 'Search visibility', intro: 'One-time SEO work and monthly search programmes. We never guarantee rankings.', noneLabel: { 'seo-retainer': 'No monthly SEO' } },
  { id: 'social', kind: 'items', category: 'social', title: 'Social & advertising', intro: 'Content, community and paid campaign management. Advertising spend is always separate.', noneLabel: { 'social-retainer': 'No monthly social management' } },
  { id: 'email', kind: 'items', category: 'email', title: 'Email & retention', intro: 'Set-up, campaigns and automated sequences. Platform subscriptions are separate.', noneLabel: { 'email-retainer': 'No monthly email programme' } },
  { id: 'systems', kind: 'items', category: 'systems', title: 'Systems & automation', intro: 'CRMs, reminders, WhatsApp and workflows. Messaging and software fees are separate.' },
  { id: 'care', kind: 'items', category: 'care', title: 'Care & support', intro: 'Keep your website secure, current and improving after launch.', noneLabel: { 'care-plan': 'No care plan' } },
  { id: 'strategy', kind: 'items', category: 'strategy', title: 'Strategy', intro: 'Audits, consultations and roadmaps for better decisions.' },
  {
    id: 'bundles',
    kind: 'items',
    category: 'solutions',
    title: 'Complete solutions',
    intro: 'Bundled packages that combine several services. Anything a bundle already covers is never charged twice.',
    noneLabel: { 'launch-bundle': 'No launch package', 'growth-bundle': 'No monthly growth package' },
  },
  { id: 'review', kind: 'review', title: 'Review & request', intro: 'Check your selection, then request a written proposal.' },
];
