import type { APIRoute } from 'astro';
import { isIndexable, siteOrigin } from '@/lib/seo/schema';

/**
 * Until the production domain is confirmed (SITE_URL set and a production build),
 * the whole site asks crawlers to stay away. Pages also carry `noindex` meanwhile.
 */
export const GET: APIRoute = () => {
  const body = isIndexable && siteOrigin
    ? ['User-agent: *', 'Allow: /', 'Disallow: /api/', '', `Sitemap: ${siteOrigin}/sitemap-index.xml`, ''].join('\n')
    : ['# Pre-launch: indexing disabled until the production domain is confirmed.', 'User-agent: *', 'Disallow: /', ''].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
