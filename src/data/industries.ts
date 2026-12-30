/** Industry solution pages — generated at /solutions/<slug>. */
export interface Industry {
  slug: string;
  name: string;
  short: string;
  metaTitle: string;
  metaDescription: string;
  lede: string;
  intro: string;
  challenges: { title: string; body: string }[];
  /** Catalogue item ids to recommend. */
  recommended: string[];
  approach: string[];
  note?: string;
  featured?: boolean;
}

export const industries: Industry[] = [
  {
    slug: 'healthcare-wellness',
    name: 'Healthcare & wellness',
    short: 'Clinics, therapists, dental practices, diagnostic centres and wellness businesses.',
    metaTitle: 'Healthcare Website Development in Nigeria',
    metaDescription:
      'Websites, booking journeys and local SEO for clinics, therapists, dental practices and wellness businesses — designed by a studio founded with a healthcare background.',
    lede: 'Trust is the first thing a patient looks for.',
    intro:
      'Choosing a clinic or therapist is a personal, sometimes anxious decision. Evolve by Ennie was founded by someone with a background in healthcare, so we understand that a healthcare website must do more than look professional: it must reassure, explain clearly and make the next step feel easy and safe.',
    challenges: [
      { title: 'Explaining services without jargon', body: 'Patients need to understand what you offer, who it is for and what to expect — in plain language.' },
      { title: 'Making appointments effortless', body: 'Phone-only booking loses people outside opening hours. A clear, reliable booking journey does not.' },
      { title: 'Being found locally', body: 'Most patients search for care near them. Local SEO and a well-kept Google Business Profile matter enormously.' },
      { title: 'Reducing missed appointments', body: 'Consent-based reminders reduce no-shows and front-desk workload.' },
      { title: 'Educating responsibly', body: 'Patient education content builds trust and search visibility — when it is accurate and reviewed by your clinicians.' },
    ],
    recommended: ['web-premium', 'addon-booking', 'sys-appointments', 'seo-local', 'care-business', 'seo-article'],
    approach: [
      'Calm, accessible design with generous type and clear contrast.',
      'Service pages structured around patient questions.',
      'Enquiry and booking journeys that never ask for clinical details through general forms.',
      'Practitioner profiles that present real credentials accurately.',
      'Patient education content reviewed by your own clinical team before publication.',
    ],
    note:
      'We design with privacy in mind, but we do not claim compliance with specific healthcare data-protection standards unless it has been formally established for your project. Clinical information should be handled through appropriate, dedicated systems — not ordinary website forms.',
    featured: true,
  },
  {
    slug: 'retail-ecommerce',
    name: 'Retail & e-commerce',
    short: 'Shops, product brands and online stores ready to sell beyond social media.',
    metaTitle: 'E-commerce Website Development in Nigeria',
    metaDescription: 'E-commerce websites, payment integration, product SEO and retention email for Nigerian retailers and product brands.',
    lede: 'Selling through DMs does not scale.',
    intro:
      'A proper store gives customers prices, availability and checkout at any hour, and gives you orders, stock and customer data in one place. We build stores that feel considered and run reliably.',
    challenges: [
      { title: 'Order chaos', body: 'Orders arriving by DM, WhatsApp and phone are easy to miss and hard to track.' },
      { title: 'Abandoned purchases', body: 'Shoppers hesitate; gentle, automated reminders bring some of them back.' },
      { title: 'Product discovery', body: 'Good categories, search and product SEO help customers find what they came for.' },
    ],
    recommended: ['sol-ecommerce', 'email-cart', 'sys-ecommerce', 'creative-growth', 'care-business'],
    approach: ['Product photography direction and catalogue structure.', 'Checkout tested on real mobile devices and networks.', 'Order notifications by email and WhatsApp where appropriate.'],
  },
  {
    slug: 'real-estate',
    name: 'Real estate',
    short: 'Developers, agencies and property managers.',
    metaTitle: 'Real Estate Website Design in Lagos',
    metaDescription: 'Property websites, listing presentation, lead management and local SEO for real estate developers and agencies in Lagos.',
    lede: 'Property is bought on confidence.',
    intro:
      'Buyers and tenants research extensively before they call. A credible, well-organised website — with clear listings, honest information and fast enquiry handling — shortens that journey.',
    challenges: [
      { title: 'Presenting listings well', body: 'Large galleries, floor plans and location context, without slow pages.' },
      { title: 'Qualifying leads', body: 'Structured enquiries and a CRM help agents prioritise serious buyers.' },
      { title: 'Building credibility', body: 'Track record, process and team presented clearly and accurately.' },
    ],
    recommended: ['web-premium', 'sys-crm', 'sys-leads', 'seo-growth', 'social-growth'],
    approach: ['Listing templates your team can update.', 'Enquiry routing to the right agent.', 'Location-led local SEO.'],
  },
  {
    slug: 'professional-services',
    name: 'Professional services',
    short: 'Law firms, consultancies, accountants and agencies.',
    metaTitle: 'Websites for Professional Services Firms',
    metaDescription: 'Credible websites, brand identity and lead systems for law firms, consultancies, accountants and other professional services firms.',
    lede: 'Expertise should be visible before the first meeting.',
    intro: 'Clients choose advisers they trust. Your site should articulate your expertise, show your thinking and make it simple to begin a conversation.',
    challenges: [
      { title: 'Differentiation', body: 'Most firms describe themselves in the same words. Clear positioning sets you apart.' },
      { title: 'Thought leadership', body: 'Insight articles demonstrate expertise and support search visibility.' },
      { title: 'Consistent onboarding', body: 'A structured onboarding system makes a strong first impression every time.' },
    ],
    recommended: ['brand-professional', 'web-professional', 'sys-onboarding', 'seo-growth', 'social-linkedin'],
    approach: ['Positioning and messaging before design.', 'Practice-area pages structured for search.', 'Consultation booking where appropriate.'],
  },
  {
    slug: 'hospitality-lifestyle',
    name: 'Hospitality & lifestyle',
    short: 'Restaurants, hotels, salons, events and lifestyle brands.',
    metaTitle: 'Websites for Restaurants, Hotels & Lifestyle Brands',
    metaDescription: 'Atmospheric websites, digital menus, booking and social media for restaurants, hotels, salons and lifestyle brands.',
    lede: 'Atmosphere has to travel through a screen.',
    intro: 'Guests decide with their eyes. We design websites and content that convey the feeling of your space, alongside the practical details — menus, hours, bookings — people actually need.',
    challenges: [
      { title: 'Practical details first', body: 'Menus, prices, opening hours and location must be instant to find.' },
      { title: 'Reservations', body: 'Booking integrations reduce calls and missed tables.' },
      { title: 'Consistent social presence', body: 'Regular, well-made content keeps you front of mind.' },
    ],
    recommended: ['web-professional', 'addon-booking', 'design-menu', 'social-growth', 'seo-local'],
    approach: ['Photography-led art direction.', 'Mobile-first menus and booking.', 'Seasonal campaign planning.'],
  },
  {
    slug: 'education-training',
    name: 'Education & training',
    short: 'Schools, tutors, academies and course creators.',
    metaTitle: 'Websites & Learning Platforms for Education',
    metaDescription: 'Websites, enrolment journeys and learning platforms for schools, tutors, academies and course creators.',
    lede: 'Learning starts with a clear first step.',
    intro: 'Parents, students and professionals compare options carefully. Clear programme information, credible presentation and simple enrolment make the decision easier.',
    challenges: [
      { title: 'Programme clarity', body: 'Curricula, fees, dates and outcomes presented without ambiguity.' },
      { title: 'Enrolment journeys', body: 'Applications and payments online, with automated confirmations.' },
      { title: 'Delivering courses', body: 'Learning platforms for online or blended teaching, where needed.' },
    ],
    recommended: ['web-professional', 'web-custom', 'email-welcome', 'sys-onboarding', 'seo-local'],
    approach: ['Information architecture for several audiences.', 'Accessible design for all ages.', 'Learning platforms scoped after technical assessment.'],
  },
  {
    slug: 'personal-brands',
    name: 'Personal brands & consultants',
    short: 'Coaches, speakers, creatives and independent experts.',
    metaTitle: 'Personal Brand Websites for Consultants & Creatives',
    metaDescription: 'Personal brand websites, identity and LinkedIn positioning for consultants, coaches, speakers and independent creatives.',
    lede: 'You are the product. Present yourself accordingly.',
    intro: 'Independent experts win work through reputation. A distinctive personal brand and website give that reputation a home — and make it easy to book you.',
    challenges: [
      { title: 'Standing out', body: 'An identity that reflects your personality, not a template.' },
      { title: 'Turning attention into bookings', body: 'Clear offers, booking and lead capture.' },
      { title: 'Staying visible', body: 'Consistent content on the platforms your clients use.' },
    ],
    recommended: ['brand-starter', 'web-professional', 'social-linkedin', 'email-capture', 'email-essentials'],
    approach: ['Voice and positioning workshop.', 'Portfolio and speaking pages.', 'Newsletter set-up to own your audience.'],
  },
  {
    slug: 'startups',
    name: 'Startups & growing businesses',
    short: 'New ventures and businesses entering their next stage.',
    metaTitle: 'Digital Solutions for Startups & Small Businesses',
    metaDescription: 'Launch packages, branding, websites and growth retainers for startups and small businesses in Nigeria and worldwide.',
    lede: 'Start as you mean to continue.',
    intro: 'Early decisions shape everything that follows. We help new and growing businesses launch with a coherent brand, a credible website and systems that will not need replacing in a year.',
    challenges: [
      { title: 'Launching on a budget', body: 'A sequenced plan that prioritises what matters now.' },
      { title: 'Looking established', body: 'A coherent identity and website build trust from day one.' },
      { title: 'Scaling sensibly', body: 'Foundations designed to grow with you.' },
    ],
    recommended: ['sol-launch', 'strat-launch', 'sol-growth', 'care-essential'],
    approach: ['Launch strategy and sequencing.', 'Brand and website designed together.', 'A growth retainer once the foundations are in place.'],
  },
];

export const getIndustry = (slug: string) => industries.find((i) => i.slug === slug);
