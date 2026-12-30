import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

/**
 * Portfolio projects. `status` is mandatory and always displayed, so concept work,
 * work in progress and live client projects can never be confused.
 * `verifiedResults` must only contain outcomes the client has confirmed.
 */
const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: ({ image }) => z.object({
    title: z.string(),
    client: z.string(),
    industry: z.string(),
    projectType: z.string(),
    year: z.string().optional(),
    status: z.enum(['live', 'in-progress', 'concept', 'details-pending']),
    statusNote: z.string().optional(),
    summary: z.string(),
    order: z.number().default(99),
    featured: z.boolean().default(false),
    services: z.array(z.string()).default([]),
    focus: z.array(z.string()).default([]),
    liveUrl: z.url().optional(),
    verifiedResults: z.array(z.object({ label: z.string(), value: z.string() })).default([]),
    /** Art direction for the generated cover when no approved imagery exists yet. */
    palette: z.object({ bg: z.string(), fg: z.string(), accent: z.string() }),
    motif: z.enum(['grid', 'arc', 'facet']).default('arc'),
    /** Real screenshot of the shipped work, optimised by astro:assets. */
    cover: image().optional(),
    coverAlt: z.string().optional(),
    /** Short line shown with the live link, e.g. what the visitor will find there. */
    liveLabel: z.string().optional(),
    seoDescription: z.string(),
  }),
});

/**
 * The Evolve Journal (served at /insights). Every article is authored by the studio, never by an
 * invented person. `status: draft` articles are visible on the local dev server only, marked as
 * drafts and noindexed; production builds leave them out entirely (see lib/journal.ts).
 * Every factual claim must trace to an entry in `sources`.
 */
const insights = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/insights' }),
  schema: z.object({
    title: z.string(),
    /** Standfirst: shown under the title and used as the default meta description. */
    description: z.string(),
    /** Shorter teaser for cards and lists; falls back to the description. */
    excerpt: z.string().optional(),
    category: z.enum([
      'Studio Stories',
      'Design and Branding',
      'Technology and AI',
      'Business and Strategy',
      'Digital Transformation',
      'The Business Edit',
    ]),
    /** Finer subject, used for the generative cover motif. */
    topic: z
      .enum(['Website development', 'Branding', 'Digital growth', 'SEO', 'Business systems', 'Customer experience', 'Metamorphosis', 'AI', 'Change'])
      .optional(),
    author: z.enum(['Evolve by Ennie', 'The Evolve Journal']).default('Evolve by Ennie'),
    status: z.enum(['draft', 'published']).default('published'),
    published: z.coerce.date(),
    updated: z.coerce.date().optional(),
    /** The Business Edit: the date of the development being discussed. */
    eventDate: z.coerce.date().optional(),
    /** Catalogue category to promote in the article's closing CTA. */
    service: z.enum(['websites', 'seo', 'branding', 'social', 'email', 'systems', 'care', 'strategy']),
    featured: z.boolean().default(false),
    /** Slugs of related articles, shown first under "Keep reading". */
    related: z.array(z.string()).default([]),
    /** Cover motif override and its text alternative. */
    cover: z.enum(['butterfly', 'mind', 'memory', 'tide', 'tracker']).optional(),
    coverAlt: z.string().optional(),
    seoTitle: z.string().optional(),
    seoDescription: z.string().optional(),
    sources: z
      .array(
        z.object({
          label: z.string(),
          url: z.url(),
          publisher: z.string().optional(),
          /** Publication date of the source, as the source gives it. */
          date: z.string().optional(),
        }),
      )
      .default([]),
  }),
});

export const collections = { projects, insights };
