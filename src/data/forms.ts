/** Option lists shared by enquiry forms. */
export const budgets = [
  'Under ₦250,000',
  '₦250,000 – ₦500,000',
  '₦500,000 – ₦1,000,000',
  '₦1,000,000 – ₦2,500,000',
  'Above ₦2,500,000',
  'International budget (USD)',
  'Not sure yet',
] as const;

export const timelines = ['As soon as possible', 'Within a month', '1–3 months', '3–6 months', 'Flexible / exploring'] as const;

export const industryOptions = [
  'Healthcare & wellness',
  'Retail & e-commerce',
  'Real estate',
  'Professional services',
  'Hospitality & lifestyle',
  'Education & training',
  'Personal brand / consultant',
  'Startup / technology',
  'Non-profit',
  'Other',
] as const;

export const reviewChallenges = [
  'Not enough enquiries or sales',
  'Hard to find on Google',
  'Looks outdated',
  'Difficult to use on mobile',
  'Slow to load',
  'Hard to update',
  'Something else',
] as const;
