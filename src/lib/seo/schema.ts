/**
 * Schema.org builders. Only factual data from config is emitted —
 * no ratings, reviews, awards or invented contact details.
 */
import { site } from '@/config/site';
import { formatMoney } from '@/lib/pricing/money';
import type { CatalogueItem } from '@/types/catalogue';

type Json = Record<string, unknown>;

/** Site origin, or null until SITE_URL is configured. */
export const siteOrigin: string | null = import.meta.env.SITE ? String(import.meta.env.SITE).replace(/\/$/, '') : null;

/** Pages are only indexable once the production domain is confirmed. */
export const isIndexable = Boolean(siteOrigin) && import.meta.env.PROD;

export function absoluteUrl(path: string): string {
  return siteOrigin ? new URL(path, siteOrigin + '/').toString() : path;
}

const orgId = () => absoluteUrl('/#organisation');
const founderId = () => absoluteUrl('/about#founder');

export function organisationSchema(): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfessionalService',
    '@id': orgId(),
    name: site.name,
    alternateName: 'evolve.',
    description: site.description,
    slogan: site.tagline,
    url: absoluteUrl('/'),
    logo: absoluteUrl('/brand/monogram.svg'),
    image: absoluteUrl('/og/default.png'),
    founder: { '@id': founderId() },
    address: { '@type': 'PostalAddress', addressLocality: site.location.city, addressCountry: site.location.countryCode },
    areaServed: [{ '@type': 'Country', name: 'Nigeria' }, 'Worldwide'],
    knowsAbout: ['Web design', 'Web development', 'Branding', 'Search engine optimisation', 'Digital marketing', 'Business automation'],
    ...(site.contact.email ? { email: site.contact.email } : {}),
    ...(site.contact.phone ? { telephone: site.contact.phone } : {}),
    ...(site.social.length ? { sameAs: site.social.map((s) => s.url) } : {}),
  };
}

export function founderSchema(): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': founderId(),
    name: site.founder.name,
    givenName: site.founder.givenName,
    familyName: site.founder.familyName,
    jobTitle: site.founder.role,
    worksFor: { '@id': orgId() },
    url: absoluteUrl('/about'),
    ...(site.founder.portrait ? { image: absoluteUrl(site.founder.portrait.src) } : {}),
  };
}

export function websiteSchema(): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: site.name,
    url: absoluteUrl('/'),
    inLanguage: site.lang,
    publisher: { '@id': orgId() },
  };
}

export function breadcrumbSchema(items: { name: string; href: string }[]): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: item.name,
      item: absoluteUrl(item.href),
    })),
  };
}

export function serviceSchema(opts: { name: string; description: string; path: string; items: CatalogueItem[] }): Json {
  const offers = opts.items
    .filter((i) => i.price.NGN)
    .map((i) => ({
      '@type': 'Offer',
      name: i.name,
      priceCurrency: 'NGN',
      price: (i.price.NGN!.amount / 100).toFixed(0),
      description: `${i.summary} ${i.price.NGN!.from ? `Starting price ${formatMoney(i.price.NGN!.amount, 'NGN')}.` : ''}`.trim(),
      ...(i.billing === 'monthly'
        ? { priceSpecification: { '@type': 'UnitPriceSpecification', price: (i.price.NGN!.amount / 100).toFixed(0), priceCurrency: 'NGN', unitText: 'MONTH' } }
        : {}),
    }));
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: opts.name,
    description: opts.description,
    url: absoluteUrl(opts.path),
    provider: { '@id': orgId() },
    areaServed: [{ '@type': 'Country', name: 'Nigeria' }, 'Worldwide'],
    ...(offers.length ? { hasOfferCatalog: { '@type': 'OfferCatalog', name: opts.name, itemListElement: offers } } : {}),
  };
}

export function articleSchema(opts: { title: string; description: string; path: string; published: Date; updated?: Date; image?: string; author?: string; section?: string; citations?: string[] }): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: opts.title,
    description: opts.description,
    mainEntityOfPage: absoluteUrl(opts.path),
    datePublished: opts.published.toISOString(),
    dateModified: (opts.updated ?? opts.published).toISOString(),
    // Journal pieces are written by the studio, not attributed to an individual.
    author: opts.author ? { '@type': 'Organization', '@id': orgId(), name: opts.author } : { '@id': founderId(), '@type': 'Person', name: site.founder.name },
    ...(opts.section ? { articleSection: opts.section } : {}),
    ...(opts.citations?.length ? { citation: opts.citations } : {}),
    publisher: { '@id': orgId() },
    inLanguage: site.lang,
    ...(opts.image ? { image: absoluteUrl(opts.image) } : {}),
  };
}

export function faqSchema(faqs: readonly { q: string; a: string }[]): Json {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
  };
}
