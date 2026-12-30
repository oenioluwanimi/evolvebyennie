/**
 * Central brand & business configuration.
 * Change the brand name, contact details, founder photography or social links HERE —
 * every page, component, structured-data block and email template reads from this file.
 *
 * Anything set to `null` is treated as "not yet confirmed" and is hidden from the site
 * rather than replaced with an invented value.
 */

export interface FounderPortrait {
  /** Path under /public, e.g. '/images/founder/portrait.avif'. */
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface SocialLink {
  label: string;
  url: string;
}

export const site = {
  name: 'Evolve by Ennie',
  wordmark: 'evolve',
  signature: 'by ennie',
  monogram: 'e',
  descriptor: 'Independent Digital Studio',
  tagline: 'Beyond the expected.',
  supportingTagline: 'Beyond websites. Built for growth.',
  description:
    'Evolve by Ennie is an independent digital studio in Lagos, Nigeria, designing websites, brands and business systems for ambitious businesses worldwide.',
  lang: 'en-GB',
  locale: 'en_GB',

  location: {
    city: 'Lagos',
    country: 'Nigeria',
    countryCode: 'NG',
    statement: 'Based in Lagos. Built for the world.',
    timezone: 'Africa/Lagos',
  },

  founder: {
    name: 'Enioluwanimi Oladele',
    givenName: 'Enioluwanimi',
    familyName: 'Oladele',
    role: 'Founder & Creative Director',
    /** Studio statement (not a personal quote). Owner to review wording. */
    statement:
      'Good businesses are too often held back by digital work that looks fine but does not help them operate, sell or grow. Evolve exists to close that gap.',
    /** Short founder introduction. Owner to review wording. */
    intro:
      'With a background spanning healthcare, business operations, strategy and creative technology, the studio’s founder brings an unusual blend of perspectives: how things should look, how they should feel, and how they need to work on an ordinary busy day.',
    /**
     * The founder's own photography, supplied by the owner. Files live in /public/images/founder/.
     * Any slot left `null` falls back to the portrait (or, with none, to abstract brand
     * artwork — never a stand-in person).
     */
    portrait: {
      src: '/images/founder/portrait.webp',
      alt: 'Enioluwanimi Oladele, Founder and Creative Director of Evolve by Ennie, in a black off-the-shoulder gown, standing before ivory drapes',
      width: 720,
      height: 1080,
    } as FounderPortrait | null,
    portraitLandscape: null as FounderPortrait | null,
    portraitMonochrome: null as FounderPortrait | null,
  },

  /**
   * Contact channels. Unconfirmed channels stay `null` and are not rendered.
   * whatsapp: international format digits only, e.g. '2348012345678'.
   */
  contact: {
    email: (import.meta.env.PUBLIC_CONTACT_EMAIL as string | undefined) || null,
    phone: (import.meta.env.PUBLIC_CONTACT_PHONE as string | undefined) || null,
    whatsapp: (import.meta.env.PUBLIC_WHATSAPP_NUMBER as string | undefined) || null,
    bookingUrl: (import.meta.env.PUBLIC_BOOKING_URL as string | undefined) || null,
    responseTime: 'within two working days',
  },

  /** Add confirmed profiles only, e.g. { label: 'Instagram', url: 'https://instagram.com/…' } */
  social: [] as SocialLink[],

  analytics: {
    ga4Id: (import.meta.env.PUBLIC_GA4_ID as string | undefined) || null,
    searchConsoleVerification:
      (import.meta.env.PUBLIC_GSC_VERIFICATION as string | undefined) || null,
  },
} as const;

export type Site = typeof site;

export function whatsappLink(message?: string): string | null {
  if (!site.contact.whatsapp) return null;
  const text = message ? `?text=${encodeURIComponent(message)}` : '';
  return `https://wa.me/${site.contact.whatsapp}${text}`;
}
