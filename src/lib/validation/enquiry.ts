/**
 * Enquiry schemas — shared by the browser (instant feedback) and the API (authoritative).
 * Deliberately collects no sensitive or medical information.
 */
import { z } from 'zod';
import { budgets, timelines, industryOptions, reviewChallenges } from '@/data/forms';

const trimmed = (max: number) => z.string().trim().max(max, `Please keep this under ${max} characters.`);
const optionalText = (max: number) => trimmed(max).optional().default('');

/** Accepts "example.com" and normalises it to https://example.com */
export const websiteUrl = z
  .string()
  .trim()
  .max(300)
  .transform((v) => (v && !/^https?:\/\//i.test(v) ? `https://${v}` : v))
  .pipe(z.union([z.literal(''), z.url({ protocol: /^https?$/, error: 'Please enter a valid web address, e.g. yourbusiness.com' })]));

const base = {
  name: trimmed(120).min(2, 'Please tell us your name.'),
  email: z.email({ error: 'Please enter a valid email address.' }).max(200),
  phone: optionalText(40),
  business: optionalText(160),
  consent: z.literal(true, { error: 'Please confirm we may contact you about this enquiry.' }),
  /** Honeypot: must stay empty. */
  company_url: z.string().max(0).optional().default(''),
  /** Timestamp the form was rendered (ms) — submissions faster than a human are rejected. */
  startedAt: z.number().int().positive().optional(),
};

export const projectEnquiry = z.object({
  type: z.literal('project'),
  ...base,
  services: z.array(z.string().max(40)).max(12).default([]),
  budget: z.enum(budgets).or(z.literal('')).default(''),
  timeline: z.enum(timelines).or(z.literal('')).default(''),
  website: websiteUrl.optional().default(''),
  message: trimmed(4000).min(10, 'Please share a little about your project (at least a sentence).'),
});

export const reviewRequest = z.object({
  type: z.literal('review'),
  ...base,
  business: trimmed(160).min(2, 'Please tell us your business name.'),
  websiteUrl: websiteUrl.refine((v) => v !== '', 'Please enter your website address.'),
  challenge: z.enum(reviewChallenges, { error: 'Please choose your main challenge.' }),
  improvement: trimmed(1500).min(5, 'Please tell us what you would most like to improve.'),
});

export const contactMessage = z.object({
  type: z.literal('contact'),
  ...base,
  subject: trimmed(160).min(2, 'Please add a subject.'),
  message: trimmed(4000).min(10, 'Please write a short message.'),
});

export const proposalRequest = z.object({
  type: z.literal('proposal'),
  ...base,
  business: trimmed(160).min(2, 'Please tell us your business name.'),
  location: trimmed(120).min(2, 'Please tell us where your business is based.'),
  industry: z.enum(industryOptions, { error: 'Please choose an industry.' }),
  existingWebsite: websiteUrl.optional().default(''),
  timeline: z.enum(timelines, { error: 'Please choose a timeline.' }),
  details: optionalText(4000),
  currency: z.enum(['NGN', 'USD']),
  hasExistingWebsite: z.boolean().default(false),
  goals: z.array(z.string().max(30)).max(10).default([]),
  selections: z
    .array(z.object({ id: z.string().max(40), qty: z.number().int().min(1).max(1000).optional() }))
    .min(1, 'Please select at least one service.')
    .max(60),
});

export const enquirySchema = z.discriminatedUnion('type', [projectEnquiry, reviewRequest, contactMessage, proposalRequest]);

export type EnquiryInput = z.input<typeof enquirySchema>;
export type Enquiry = z.output<typeof enquirySchema>;

/** Flatten Zod issues to { field: message } for accessible inline errors. */
export function fieldErrors(error: z.ZodError): Record<string, string> {
  const out: Record<string, string> = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? 'form');
    if (!out[key]) out[key] = issue.message;
  }
  return out;
}

export interface EnquiryResponse {
  ok: boolean;
  /** 'sent' = delivered by the configured provider; 'development' = logged locally only. */
  mode?: 'sent' | 'development';
  reference?: string;
  acknowledgementSent?: boolean;
  error?: string;
  fieldErrors?: Record<string, string>;
}
