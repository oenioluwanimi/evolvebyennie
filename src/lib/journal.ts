import { getCollection, type CollectionEntry } from 'astro:content';

export type Article = CollectionEntry<'insights'>;

export const journal = {
  name: 'The Evolve Journal',
  tagline: 'Perspectives on design, technology, business and the art of becoming.',
} as const;

/** The journal's sections, in display order. */
export const sections = [
  'Studio Stories',
  'Design and Branding',
  'Technology and AI',
  'Business and Strategy',
  'Digital Transformation',
  'The Business Edit',
] as const;

/**
 * The signature story: always the first article a visitor meets, whatever is published after it.
 * Change this slug to feature a different article. If it is unavailable (for example, still a
 * draft in a production build), the article marked `featured: true`, then the newest, leads.
 */
export const featuredSlug = 'the-beauty-of-becoming';

/** Drafts are shown on the local dev server for review, never in a production build. */
export const showDrafts = import.meta.env.DEV;
export const isDraft = (a: Article) => a.data.status === 'draft';

export async function getArticles(): Promise<Article[]> {
  const all = await getCollection('insights', (e) => showDrafts || e.data.status === 'published');
  return all.sort((a, b) => b.data.published.valueOf() - a.data.published.valueOf());
}

export function featuredOf(all: Article[]): Article | undefined {
  return all.find((a) => a.id === featuredSlug) ?? all.find((a) => a.data.featured) ?? all[0];
}

/** Explicitly related articles first, then the same section, then the most recent. */
export function relatedTo(article: Article, all: Article[], limit = 3): Article[] {
  const others = all.filter((a) => a.id !== article.id);
  const picked: Article[] = [];
  const add = (a: Article | undefined) => {
    if (a && !picked.includes(a) && picked.length < limit) picked.push(a);
  };
  article.data.related.forEach((slug) => add(others.find((a) => a.id === slug)));
  others.filter((a) => a.data.category === article.data.category).forEach(add);
  others.forEach(add);
  return picked;
}

export const excerptOf = (a: Article) => a.data.excerpt ?? a.data.description;
