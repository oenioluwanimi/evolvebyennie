/** Studio-wide editorial content: process, goals, FAQs and capabilities. */

export const processSteps = [
  { id: 'discover', name: 'Discover', body: 'We listen first: your customers, your operations, your ambitions and the constraints you work within.' },
  { id: 'strategise', name: 'Strategise', body: 'We decide what matters most, what to leave out and how success will be judged.' },
  { id: 'design', name: 'Design', body: 'Art direction, structure and detail — shaped around the people who will use it.' },
  { id: 'develop', name: 'Develop', body: 'Clean, accessible, fast code and carefully configured systems, tested on real devices.' },
  { id: 'launch', name: 'Launch', body: 'A calm, checked go-live, with training and documentation so you are never dependent on us.' },
  { id: 'evolve', name: 'Evolve', body: 'We measure, maintain and improve. The work keeps moving because your business does.' },
] as const;

export const capabilities = ['Design', 'Technology', 'Strategy', 'Growth', 'Branding', 'Systems', 'Motion', 'Search'];

/** Business goals: used on the homepage, the service finder and the configurator. */
export const goals = [
  {
    id: 'start',
    label: 'I am starting a business.',
    answer: 'Launch with a coherent brand, a credible website and the essentials configured properly.',
    recommend: ['sol-launch', 'brand-starter', 'web-professional', 'gbp-setup'],
    href: '/solutions#business-launch-package',
  },
  {
    id: 'website',
    label: 'I need a better website.',
    answer: 'Replace a site that undersells you with one that explains, persuades and converts.',
    recommend: ['web-professional', 'web-premium', 'web-redesign', 'care-business'],
    href: '/services/website-development',
  },
  {
    id: 'customers',
    label: 'I want to attract more customers.',
    answer: 'Combine local search, consistent social content and email to be found and remembered.',
    recommend: ['seo-local', 'social-essentials', 'email-essentials', 'sol-growth'],
    href: '/solutions#business-growth-package',
  },
  {
    id: 'sell',
    label: 'I want to sell online.',
    answer: 'A proper store with payments, notifications and recovery emails — not DMs and screenshots.',
    recommend: ['sol-ecommerce', 'web-ecommerce', 'email-cart', 'sys-ecommerce'],
    href: '/solutions#e-commerce-launch-package',
  },
  {
    id: 'systems',
    label: 'I need smarter business systems.',
    answer: 'CRMs, reminders, onboarding and dashboards that give your team time back.',
    recommend: ['sys-crm', 'sys-appointments', 'sys-whatsapp', 'strat-process'],
    href: '/services/business-systems-automation',
  },
  {
    id: 'support',
    label: 'I need ongoing digital support.',
    answer: 'A dependable partner for maintenance, updates, reporting and steady improvement.',
    recommend: ['care-business', 'care-premium', 'sol-partner', 'sys-support'],
    href: '/solutions#digital-growth-partner',
  },
] as const;

export type GoalId = (typeof goals)[number]['id'];

export const generalFaqs = [
  { q: 'Where are you based, and do you work internationally?', a: 'The studio is based in Lagos, Nigeria, and works with clients in Nigeria and abroad. Collaboration happens remotely, with calls scheduled across time zones.' },
  { q: 'Why are international prices different from naira prices?', a: 'International prices are set separately to reflect the market and the scope typically involved. They are not currency conversions. Where no international price is listed, we will quote individually.' },
  { q: 'Are the prices on the website final?', a: 'They are starting prices and non-binding estimates. Your final quotation is confirmed in writing after a short discovery conversation.' },
  { q: 'How do payments work?', a: 'Small services are paid upfront. Standard website projects are split 60% to begin and 40% before launch. Larger custom projects are split 50/30/20 across agreed milestones. Monthly services are paid before each month.' },
  { q: 'What is not included in your prices?', a: 'Domains, hosting, advertising spend, software subscriptions, third-party fees and applicable taxes are separate.' },
  { q: 'Can you guarantee results?', a: 'No ethical studio can guarantee rankings, revenue or followers. We commit to careful, accountable work and transparent reporting.' },
  { q: 'Do I own my website and designs?', a: 'Yes. On final payment you own the approved designs, content we create for you and your website. Third-party software remains subject to its own licences.' },
  { q: 'Do you offer a free consultation?', a: 'We offer a free preliminary website review and a short introductory call for new projects. In-depth strategy consultations are a paid service.' },
];
