/**
 * Service finder — transparent, rule-based recommendations.
 * Each rule adds items with a human-readable reason; nothing here is opaque or AI-generated.
 */
import type { GoalId } from '@/data/studio';

export interface FinderAnswers {
  stage: 'idea' | 'new' | 'no-site' | 'has-site';
  goal: GoalId;
  budget: 'low' | 'mid' | 'high' | 'custom' | 'unsure';
  ongoing: 'yes' | 'later' | 'no';
  sells: boolean;
}

export interface Recommendation {
  id: string;
  reason: string;
}

export const finderQuestions = {
  stage: {
    label: 'Where is your business today?',
    options: [
      { value: 'idea', label: 'Still an idea, launching soon' },
      { value: 'new', label: 'Newly started' },
      { value: 'no-site', label: 'Established, but without a website' },
      { value: 'has-site', label: 'Established, with a website' },
    ],
  },
  budget: {
    label: 'Roughly what could you invest upfront?',
    options: [
      { value: 'low', label: 'Under ₦250,000' },
      { value: 'mid', label: '₦250,000 – ₦700,000' },
      { value: 'high', label: '₦700,000 – ₦1,500,000' },
      { value: 'custom', label: 'More than ₦1,500,000' },
      { value: 'unsure', label: 'Not sure yet' },
    ],
  },
  ongoing: {
    label: 'Would you like ongoing monthly support?',
    options: [
      { value: 'yes', label: 'Yes, I want a partner' },
      { value: 'later', label: 'Maybe later' },
      { value: 'no', label: 'No, just the project' },
    ],
  },
  sells: {
    label: 'Do you sell physical or digital products?',
    options: [
      { value: 'yes', label: 'Yes' },
      { value: 'no', label: 'No — services only' },
    ],
  },
} as const;

export function recommend(a: FinderAnswers): Recommendation[] {
  const out: Recommendation[] = [];
  const add = (id: string, reason: string) => {
    if (!out.some((r) => r.id === id)) out.push({ id, reason });
  };
  const hasSite = a.stage === 'has-site';
  const early = a.stage === 'idea' || a.stage === 'new';
  const big = a.budget === 'high' || a.budget === 'custom';

  // Selling online takes precedence when it is the goal or the business sells products.
  if (a.goal === 'sell' || (a.sells && a.goal !== 'systems' && a.goal !== 'support')) {
    if (a.budget === 'low') {
      add('web-essential', 'An affordable first step: a credible site that sends buyers to WhatsApp, until an online store makes sense.');
      add('sys-whatsapp', 'A WhatsApp Business catalogue lets customers browse and order without a full store.');
    } else {
      add('sol-ecommerce', 'Everything needed to sell online in one package: store, payments, notifications and cart recovery.');
      add('email-cart', 'Abandoned-cart emails recover some hesitant shoppers — included in the package if chosen.');
    }
  }

  switch (a.goal) {
    case 'start':
      if (a.budget === 'low') {
        add('web-essential', 'A professional 1–3 page website that fits a launch budget.');
        add('brand-starter', 'The essentials of a visual identity, so everything looks consistent from day one.');
        add('gbp-setup', 'Appear on Google Maps when people search nearby.');
      } else {
        add('sol-launch', 'Website, brand, social set-up, Google profile and email in one coordinated launch.');
        if (big) add('strat-launch', 'A sequenced launch plan, so every channel goes live in the right order.');
      }
      break;
    case 'website':
      if (a.budget === 'custom') add('web-custom', 'Portals and platforms need a bespoke build, scoped after a technical assessment.');
      else if (a.budget === 'high') add('web-premium', 'Bespoke design, booking, CRM integration and conversion tracking.');
      else if (a.budget === 'low') add(hasSite ? 'web-redesign' : 'web-essential', hasSite ? 'A focused redesign of the site you already have.' : 'A credible, focused site within budget.');
      else add('web-professional', 'Custom design, a blog and lead capture — the right fit for most growing businesses.');
      if (hasSite) add('strat-website-audit', 'Understand exactly what to fix before you rebuild.');
      break;
    case 'customers':
      if (!hasSite && !out.some((r) => r.id.startsWith('web-') || r.id.startsWith('sol-')))
        add(a.budget === 'low' ? 'web-essential' : 'web-professional', 'Search and social work best when they lead somewhere credible.');
      if (big && a.ongoing !== 'no') add('sol-growth', 'Local SEO, social media, email and website care, coordinated monthly.');
      else {
        add('seo-local', 'Local visibility is usually the quickest route to more enquiries.');
        add('social-essentials', 'A consistent presence on the platform your customers use most.');
      }
      break;
    case 'systems':
      add('strat-process', 'Map where time and leads are lost before choosing any software.');
      add('sys-crm', 'One place for every lead, client and conversation.');
      add(a.sells ? 'sys-ecommerce' : 'sys-appointments', a.sells ? 'Orders and stock updates that run themselves.' : 'Automated reminders reduce no-shows and admin.');
      break;
    case 'support':
      if (big && a.ongoing === 'yes') add('sol-partner', 'An outsourced digital department: website, SEO, social, design, email and systems.');
      else add(a.budget === 'low' ? 'care-essential' : a.budget === 'mid' ? 'care-business' : 'care-premium', 'Monthly care keeps your site secure, current and improving.');
      break;
  }

  if (a.ongoing === 'yes' && !out.some((r) => r.id.startsWith('care-') || r.id === 'sol-growth' || r.id === 'sol-partner') && (hasSite || out.some((r) => r.id.startsWith('web-') || r.id.startsWith('sol-')))) {
    add(a.budget === 'low' ? 'care-essential' : 'care-business', 'Ongoing care protects your investment after launch.');
  }
  if (a.budget === 'unsure' || (early && a.goal !== 'start')) {
    add('strat-consult', 'A focused hour to agree priorities and a realistic budget before committing.');
  }
  return out.slice(0, 5);
}
