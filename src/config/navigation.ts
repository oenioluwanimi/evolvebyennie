import { categories, categoryHref } from '@/data/services';

export interface NavLink {
  label: string;
  href: string;
  description?: string;
}

export const primaryNav: NavLink[] = [
  { label: 'Services', href: '/services' },
  { label: 'Work', href: '/work' },
  { label: 'Solutions', href: '/solutions' },
  { label: 'Pricing', href: '/pricing' },
  { label: 'About', href: '/about' },
  { label: 'Journal', href: '/insights' },
];

export const primaryCta: NavLink = { label: 'Start a project', href: '/start-a-project' };

export const servicesMenu: NavLink[] = categories.map((c) => ({
  label: c.shortName,
  href: categoryHref(c),
  description: c.name,
}));

export const secondaryNav: NavLink[] = [
  { label: 'The Lab', href: '/lab' },
  { label: 'Free website review', href: '/website-review' },
  { label: 'Service finder', href: '/service-finder' },
  { label: 'FAQ', href: '/faq' },
  { label: 'Contact', href: '/contact' },
];

export const legalNav: NavLink[] = [
  { label: 'Privacy', href: '/privacy' },
  { label: 'Terms', href: '/terms' },
];
