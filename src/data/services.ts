/**
 * Editorial content for the eight service categories. Prices are NOT stored here —
 * service pages pull packages and add-ons from src/data/catalogue.ts.
 * Add a category here and its page at /services/<slug> is generated automatically.
 */
import type { Pillars, ServiceCategory } from '@/types/catalogue';

export const pillars: Pillars[] = [
  {
    id: 'build',
    name: 'Build',
    line: 'Websites, branding and digital experiences.',
    story: 'We give an idea its structure: the brand that defines it, and the website and experiences that carry it into the world.',
    figure: 'Structure, assembled',
    categories: ['websites', 'branding'],
  },
  {
    id: 'grow',
    name: 'Grow',
    line: 'SEO, digital marketing, social media and customer engagement.',
    story: 'Then we widen the circle — search, social and email that bring the right people to you, and bring them back.',
    figure: 'Reach, widening',
    categories: ['seo', 'social', 'email'],
  },
  {
    id: 'manage',
    name: 'Manage',
    line: 'Website care, business systems and ongoing digital support.',
    story: 'We keep everything connected and running: care, automation and the systems behind a calm, efficient business.',
    figure: 'A connected system',
    categories: ['care', 'systems'],
  },
  {
    id: 'advise',
    name: 'Advise',
    line: 'Strategy, consulting and digital transformation.',
    story: 'And we help you choose the next direction, with strategy and transformation grounded in evidence rather than trends.',
    figure: 'A direction, chosen',
    categories: ['strategy'],
  },
];

export const categories: ServiceCategory[] = [
  {
    id: 'websites',
    slug: 'website-development',
    pillar: 'build',
    index: 'A',
    name: 'Website development & digital experiences',
    shortName: 'Websites',
    headline: 'Websites that work as hard as',
    accent: 'you do.',
    intro:
      'From a focused three-page presence to a custom client portal, every site is designed around one question: what should a visitor understand, feel and do next? The answer shapes the structure, the words and the code.',
    metaTitle: 'Website Design & Development in Lagos, Nigeria',
    metaDescription:
      'Custom website design and development for Nigerian and international businesses — from essential sites to e-commerce and bespoke web applications. Transparent starting prices.',
    problems: [
      'Your business has outgrown a site that was built in a hurry.',
      'Customers find you on Instagram but cannot see your prices, services or credibility in one place.',
      'Enquiries arrive through five channels and some are simply lost.',
      'The site looks dated on a phone, which is where most visitors arrive.',
      'You cannot update anything without calling a developer.',
    ],
    benefits: [
      { title: 'Clarity before decoration', body: 'We plan content and journeys first, so the design amplifies a clear message rather than disguising a muddled one.' },
      { title: 'Built to be found', body: 'Semantic markup, fast pages and sound technical SEO are part of every grade — not an upsell.' },
      { title: 'Yours to run', body: 'Sensible content management and handover training mean everyday edits do not need us.' },
      { title: 'Ready to grow', body: 'Each grade is engineered so pages, features and integrations can be added later without starting again.' },
    ],
    process: [
      { title: 'Discovery', body: 'A structured conversation about your customers, competitors, goals and constraints.' },
      { title: 'Structure & content', body: 'Sitemap, page priorities and the words that carry them.' },
      { title: 'Design', body: 'Art direction, then high-fidelity designs for desktop and mobile.' },
      { title: 'Build & test', body: 'Development, content entry, accessibility and performance checks across devices.' },
      { title: 'Launch & handover', body: 'Go-live, analytics, training and a calm first month.' },
    ],
    faqs: [
      { q: 'How long does a website take?', a: 'An Essential Website typically takes two to three weeks once content is ready. Professional and Premium sites usually take four to ten weeks. Custom platforms are scheduled after technical assessment.' },
      { q: 'Are domain and hosting included?', a: 'No. Domain registration, hosting and third-party subscriptions are paid separately so that you own them outright. We will recommend and configure suitable options.' },
      { q: 'Will I be able to edit the site myself?', a: 'Professional sites and above include a content management system and a handover session. Essential sites can include one on request.' },
      { q: 'Do you build on WordPress, Shopify or custom code?', a: 'Whichever serves the project. We recommend a platform after discovery, based on your budget, team and growth plans — not habit.' },
    ],
    related: ['branding', 'seo', 'care'],
    packagesTitle: 'Five website grades',
  },
  {
    id: 'seo',
    slug: 'seo-digital-visibility',
    pillar: 'grow',
    index: 'B',
    name: 'SEO & digital visibility',
    shortName: 'SEO',
    headline: 'Be found by the people',
    accent: 'already looking.',
    intro:
      'Search engine optimisation is patient, cumulative work. We improve the technical health of your site, publish content that answers real questions and strengthen your local presence — and we report honestly on what changes.',
    metaTitle: 'SEO Services in Nigeria — Local & Technical SEO',
    metaDescription:
      'Ethical SEO services in Nigeria: audits, Google Business Profile, technical SEO and monthly search programmes. Clear reporting, no guaranteed-ranking promises.',
    problems: [
      'Competitors appear on Google Maps and you do not.',
      'Your website receives visitors, but not the ones who buy.',
      'You have been promised "page one" before, with nothing to show for it.',
      'Nobody can tell you which pages are indexed, or why.',
    ],
    benefits: [
      { title: 'Local first', body: 'For most businesses the fastest gains are in local search and Google Business Profile.' },
      { title: 'Content with purpose', body: 'Articles written to answer genuine customer questions, not to fill a quota.' },
      { title: 'Honest reporting', body: 'Monthly reports show what we did, what moved and what we recommend next.' },
      { title: 'Ethical methods only', body: 'No link schemes, fake reviews or tactics that put your domain at risk.' },
    ],
    process: [
      { title: 'Audit', body: 'Technical, content and local review, with a prioritised plan.' },
      { title: 'Foundations', body: 'Fix crawl, speed, structure and profile issues first.' },
      { title: 'Content & authority', body: 'Publish, optimise and earn relevant mentions over time.' },
      { title: 'Measure & refine', body: 'Track keywords and conversions, then adjust the plan monthly.' },
    ],
    faqs: [
      { q: 'Can you guarantee first-page rankings?', a: 'No — and you should be cautious of anyone who does. Search engines control rankings. We commit to sound, transparent work and clear reporting.' },
      { q: 'How soon will I see results?', a: 'Technical and local improvements can show within weeks; content-led growth usually takes several months. This is why we propose an initial three-month commitment.' },
      { q: 'Do I need a website for local SEO?', a: 'A Google Business Profile can work without one, but a fast, well-structured website makes local visibility considerably stronger.' },
    ],
    related: ['websites', 'social', 'strategy'],
    notes: ['We never guarantee specific Google rankings.'],
    packagesTitle: 'Monthly search programmes',
  },
  {
    id: 'branding',
    slug: 'branding-creative-design',
    pillar: 'build',
    index: 'C',
    name: 'Branding & creative design',
    shortName: 'Branding',
    headline: 'An identity people',
    accent: 'remember correctly.',
    intro:
      'A brand is the sum of every impression you leave. We design identities with a clear idea at their centre and the practical assets — guidelines, templates, collateral — that keep them consistent long after launch.',
    metaTitle: 'Branding & Graphic Design Services in Lagos',
    metaDescription:
      'Logo design, brand identity packages and monthly creative subscriptions from a Lagos design studio. Considered, consistent branding for growing businesses.',
    problems: [
      'Your logo was made quickly and no longer fits the business.',
      'Every flyer looks as though a different company made it.',
      'You are about to launch and need an identity that looks established.',
      'Your team needs a steady supply of on-brand graphics.',
    ],
    benefits: [
      { title: 'An idea, not just a logo', body: 'Strategy and positioning guide the visual decisions, so the identity has a reason to exist.' },
      { title: 'Built for real use', body: 'Files, templates and guidelines prepared for print, screens and everyday team use.' },
      { title: 'Consistency at scale', body: 'Creative subscriptions keep campaigns and posts coherent month after month.' },
    ],
    process: [
      { title: 'Brief & mood', body: 'Audience, values, competitors and visual references.' },
      { title: 'Concepts', body: 'Distinct directions presented with their rationale.' },
      { title: 'Refinement', body: 'The chosen direction developed and tested across applications.' },
      { title: 'Delivery', body: 'Organised files, guidelines and templates.' },
    ],
    faqs: [
      { q: 'How many revisions are included?', a: 'Individual designs include two revision rounds. Brand packages include revisions at each stage. Creative subscriptions include two revision rounds per design.' },
      { q: 'What counts as one design in a subscription?', a: 'One static graphic at standard complexity, such as a social post or flyer. Multi-page documents, animation or packaging count as several designs and are agreed in advance.' },
      { q: 'Do I own the final files?', a: 'Yes. On final payment you receive full usage rights to the approved designs and their source files.' },
    ],
    related: ['websites', 'social', 'strategy'],
    notes: [
      'Revisions: two rounds per individual design unless stated otherwise.',
      'Subscriptions cover standard-complexity static designs; larger formats use several design credits, agreed in advance.',
      'Unused subscription designs do not roll over beyond the following month.',
    ],
    packagesTitle: 'Brand packages',
  },
  {
    id: 'social',
    slug: 'social-media-digital-marketing',
    pillar: 'grow',
    index: 'D',
    name: 'Social media & digital marketing',
    shortName: 'Social',
    headline: 'Show up consistently,',
    accent: 'say something worth reading.',
    intro:
      'Social media rewards consistency and substance. We plan, design, write and schedule content that reflects your brand — and connect it to your website and enquiry journey so attention can become business.',
    metaTitle: 'Social Media Management in Nigeria',
    metaDescription:
      'Strategic social media management, content creation and advertising management for Nigerian businesses. No fake followers, no purchased engagement.',
    problems: [
      'You post in bursts, then go silent for weeks.',
      'Followers engage, but nobody enquires.',
      'Your content does not look like the quality of your work.',
      'You have tried boosting posts without a clear plan.',
    ],
    benefits: [
      { title: 'A plan, not a posting habit', body: 'Monthly calendars built around your offers, seasons and audience questions.' },
      { title: 'Content that matches your standard', body: 'Designed and edited in-house, consistent with your brand.' },
      { title: 'Connected to conversion', body: 'Clear pathways from posts to your website, WhatsApp or booking page.' },
    ],
    process: [
      { title: 'Audit & strategy', body: 'What is working, who you are talking to and what to say.' },
      { title: 'Calendar', body: 'A month of themes, formats and dates agreed in advance.' },
      { title: 'Create & publish', body: 'Design, copy, editing and scheduling.' },
      { title: 'Report', body: 'What performed, what we learnt and what changes next month.' },
    ],
    faqs: [
      { q: 'Is advertising spend included?', a: 'No. Ad spend is paid directly to the platform. Our management fee covers strategy, set-up, testing and reporting.' },
      { q: 'Do you provide photography and video?', a: 'Packages include editing your supplied footage. Shoots and production can be coordinated and quoted separately.' },
      { q: 'Can you grow my followers quickly?', a: 'We do not buy followers or engagement. Sustainable growth comes from good content, consistency and sensible promotion.' },
    ],
    related: ['branding', 'email', 'seo'],
    notes: ['Advertising budgets and physical content production are separate.', 'We never offer fake followers, purchased engagement or artificial reviews.'],
    packagesTitle: 'Monthly social programmes',
  },
  {
    id: 'email',
    slug: 'email-marketing',
    pillar: 'grow',
    index: 'E',
    name: 'Email marketing & customer retention',
    shortName: 'Email',
    headline: 'The channel you',
    accent: 'actually own.',
    intro:
      'Algorithms change; your customer list does not. We set up, design and run email programmes that welcome new customers, bring back quiet ones and keep your business in mind between purchases — with consent at every step.',
    metaTitle: 'Email Marketing Services — Campaigns & Automation',
    metaDescription:
      'Email marketing set-up, campaign design and automated sequences for growing businesses. Consent-based, well-designed and measured.',
    problems: [
      'You have a customer list but never use it.',
      'Shoppers abandon their carts and you never hear from them again.',
      'Your emails land in spam.',
    ],
    benefits: [
      { title: 'Retention over acquisition', body: 'Keeping an existing customer is usually simpler than finding a new one.' },
      { title: 'Automation that feels personal', body: 'Welcome, abandoned-cart and reactivation sequences that run quietly in the background.' },
      { title: 'Deliverability handled', body: 'Domain authentication and list hygiene so messages reach the inbox.' },
    ],
    process: [
      { title: 'Set-up', body: 'Platform, domain authentication and consent-based capture.' },
      { title: 'Design', body: 'Branded, responsive templates.' },
      { title: 'Automate', body: 'Lifecycle sequences triggered by real behaviour.' },
      { title: 'Campaign & measure', body: 'Regular campaigns and honest reporting.' },
    ],
    faqs: [
      { q: 'Which email platform do you use?', a: 'We work with established platforms and recommend one based on your list size, budget and store. Subscription costs are paid directly by you.' },
      { q: 'Is it legal to email my customers?', a: 'Only with appropriate consent. We set up compliant capture forms and unsubscribe links, and advise on using existing lists responsibly.' },
    ],
    related: ['systems', 'social', 'websites'],
    notes: ['Email platform subscriptions are separate.'],
    packagesTitle: 'Monthly email programmes',
  },
  {
    id: 'systems',
    slug: 'business-systems-automation',
    pillar: 'manage',
    index: 'F',
    name: 'Business systems & automation',
    shortName: 'Systems',
    headline: 'Less admin.',
    accent: 'More business.',
    intro:
      'Many growing businesses run on memory, spreadsheets and unread messages. We design simple, reliable systems — CRMs, booking, reminders, onboarding and dashboards — that give time back and make customers feel looked after.',
    metaTitle: 'Business Automation, CRM & WhatsApp Business Solutions',
    metaDescription:
      'CRM implementation, appointment reminders, WhatsApp Business solutions and workflow automation for small and growing businesses in Nigeria and beyond.',
    problems: [
      'Leads go cold because nobody followed up.',
      'Appointments are missed and reminders are sent by hand.',
      'You cannot see, in one place, how the business is doing.',
      'New clients receive a different experience depending on who is busy.',
    ],
    benefits: [
      { title: 'Designed around operations', body: 'We map how work actually flows before recommending any software.' },
      { title: 'Right-sized tools', body: 'The simplest system that solves the problem — not the most impressive one.' },
      { title: 'Consent and privacy built in', body: 'Customer messaging respects opt-in, privacy and unsubscribe requirements.' },
    ],
    process: [
      { title: 'Process mapping', body: 'Where time, leads and information are lost.' },
      { title: 'System design', body: 'Tool selection, data flow and responsibilities.' },
      { title: 'Implementation', body: 'Configuration, integration and testing with real scenarios.' },
      { title: 'Training & support', body: 'Your team confident; the system maintained.' },
    ],
    faqs: [
      { q: 'Are software subscriptions included?', a: 'No. Messaging charges, API costs and third-party subscriptions are separate and paid to the provider.' },
      { q: 'Can you automate WhatsApp messages?', a: 'Yes, within WhatsApp’s policies. Automated messages require customer opt-in, and some features require the WhatsApp Business Platform with its own fees.' },
      { q: 'Do you handle sensitive data such as health records?', a: 'We design systems with privacy in mind, but we do not claim compliance with specific regulatory standards unless that has been formally established for your project.' },
    ],
    related: ['care', 'email', 'strategy'],
    notes: ['Messaging charges, API costs and third-party subscriptions are separate.', 'All customer communication systems include appropriate consent, privacy and unsubscribe handling.'],
  },
  {
    id: 'care',
    slug: 'website-maintenance-support',
    pillar: 'manage',
    index: 'G',
    name: 'Website maintenance & technical support',
    shortName: 'Care',
    headline: 'Launch is',
    accent: 'the beginning.',
    intro:
      'Websites need care: updates, backups, monitoring and the steady small changes that keep them accurate. Our care plans keep your site secure, fast and current, so it continues to earn its place in the business.',
    metaTitle: 'Website Maintenance Services — Monthly Care Plans',
    metaDescription:
      'Monthly website maintenance and support plans: updates, backups, monitoring, content changes and reporting. Starting from ₦25,000 per month.',
    problems: [
      'Nobody has updated the site since launch.',
      'You would not know if the site went down.',
      'Small content changes take weeks to arrange.',
    ],
    benefits: [
      { title: 'Quietly protected', body: 'Monitoring, updates and backups handled before problems become emergencies.' },
      { title: 'Always current', body: 'Content hours for prices, team, offers and pages.' },
      { title: 'Continuously improving', body: 'Premium Care adds recommendations based on how visitors actually behave.' },
    ],
    process: [
      { title: 'Onboarding', body: 'Access, baseline health check and backup verification.' },
      { title: 'Monitor', body: 'Uptime, performance and broken links watched continuously.' },
      { title: 'Maintain', body: 'Updates and content changes on a predictable rhythm.' },
      { title: 'Report', body: 'A monthly summary of health, changes and analytics.' },
    ],
    faqs: [
      { q: 'Can you look after a site you did not build?', a: 'Usually, yes. We start with a health check; if the site needs remedial work first, we will quote it separately.' },
      { q: 'Do unused content hours roll over?', a: 'No. Hours refresh monthly so that we can plan capacity reliably.' },
    ],
    related: ['websites', 'seo', 'systems'],
    notes: ['Major redesigns, new features and custom development are billed separately.'],
    packagesTitle: 'Monthly care plans',
  },
  {
    id: 'strategy',
    slug: 'digital-strategy-consulting',
    pillar: 'advise',
    index: 'H',
    name: 'Digital strategy & consulting',
    shortName: 'Strategy',
    headline: 'Decide well',
    accent: 'before you build.',
    intro:
      'Good digital investment starts with an honest view of where you are. Our audits, assessments and roadmaps bring operational thinking to digital decisions — so you spend on what will genuinely move the business.',
    metaTitle: 'Digital Strategy Consulting & Website Audits',
    metaDescription:
      'Digital strategy consultations, website and presence audits, customer journey assessments and transformation roadmaps for ambitious businesses.',
    problems: [
      'You know something is not working, but not what.',
      'Every agency recommends the service it sells.',
      'You are planning a launch and want to get the sequence right.',
    ],
    benefits: [
      { title: 'Operational perspective', body: 'Advice grounded in how businesses actually run, not only how they look.' },
      { title: 'Independent recommendations', body: 'If you do not need a new website, we will say so.' },
      { title: 'Actionable outputs', body: 'Prioritised, costed recommendations rather than generic reports.' },
    ],
    process: [
      { title: 'Listen', body: 'Goals, constraints and context.' },
      { title: 'Assess', body: 'Evidence from your site, channels and operations.' },
      { title: 'Recommend', body: 'Clear priorities with effort and impact.' },
      { title: 'Plan', body: 'A sequenced roadmap you can act on, with or without us.' },
    ],
    faqs: [
      { q: 'What is the difference between the free review and the paid audit?', a: 'The free preliminary review is a short, manual look at your website with a few headline observations. The comprehensive audit is an in-depth assessment with a prioritised action plan.' },
      { q: 'Is the consultation fee credited against a project?', a: 'This is at the studio’s discretion and will be confirmed in writing when you book.' },
    ],
    related: ['websites', 'systems', 'seo'],
  },
];

export function getCategory(id: ServiceCategory['id']): ServiceCategory {
  const c = categories.find((x) => x.id === id);
  if (!c) throw new Error(`Unknown category ${id}`);
  return c;
}

export const categoryHref = (c: ServiceCategory) => `/services/${c.slug}`;
