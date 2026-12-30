/** Builds the command-palette index at build time from the single sources of truth. */
import { getCollection } from 'astro:content';
import { showDrafts } from '@/lib/journal';
import { categories, categoryHref } from '@/data/services';
import { industries } from '@/data/industries';
import { primaryNav, secondaryNav, legalNav } from '@/config/navigation';

export interface PaletteEntry {
  title: string;
  href: string;
  group: 'Pages' | 'Services' | 'Industries' | 'Work' | 'Insights';
  hint?: string;
  keywords?: string;
}

let cache: PaletteEntry[] | null = null;

export async function paletteEntries(): Promise<PaletteEntry[]> {
  if (cache) return cache;
  const [projects, insights] = await Promise.all([getCollection('projects'), getCollection('insights', (e) => showDrafts || e.data.status === 'published')]);
  cache = [
    { title: 'Home', href: '/', group: 'Pages' },
    ...primaryNav.map((n) => ({ title: n.label, href: n.href, group: 'Pages' as const })),
    { title: 'Start a project', href: '/start-a-project', group: 'Pages', keywords: 'enquiry contact brief hire' },
    { title: 'Project configurator', href: '/pricing#configurator', group: 'Pages', keywords: 'estimate quote calculator price cost' },
    ...secondaryNav.map((n) => ({ title: n.label, href: n.href, group: 'Pages' as const })),
    ...legalNav.map((n) => ({ title: n.label, href: n.href, group: 'Pages' as const })),
    ...categories.map((c) => ({
      title: c.name,
      href: categoryHref(c),
      group: 'Services' as const,
      hint: c.index,
      keywords: `${c.shortName} ${c.metaTitle}`,
    })),
    ...industries.map((i) => ({ title: i.name, href: `/solutions/${i.slug}`, group: 'Industries' as const, keywords: i.short })),
    ...projects.map((p) => ({ title: p.data.title, href: `/work/${p.id}`, group: 'Work' as const, hint: p.data.industry })),
    ...insights.map((a) => ({ title: a.data.title, href: `/insights/${a.id}`, group: 'Insights' as const, hint: a.data.category, keywords: `journal ${a.data.topic ?? ''}` })),
  ];
  return cache;
}
