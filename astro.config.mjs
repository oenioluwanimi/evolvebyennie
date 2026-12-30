// @ts-check
import { defineConfig } from 'astro/config';
import { loadEnv } from 'vite';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import node from '@astrojs/node';
import vercel from '@astrojs/vercel';

const env = loadEnv(process.env.NODE_ENV ?? 'development', process.cwd(), '');

/**
 * The production domain is NOT assumed. Set SITE_URL (e.g. https://evolvebyennie.com)
 * once the domain is confirmed. Until then canonical URLs and the sitemap are disabled
 * and every page carries `noindex` (see src/lib/seo/schema.ts).
 */
const site = env.SITE_URL ? env.SITE_URL.replace(/\/$/, '') : undefined;

export default defineConfig({
  site,
  trailingSlash: 'never',
  build: { format: 'directory' },
  // Static by default; only routes that export `prerender = false` (the enquiry API) run on the server.
  output: 'static',
  // On Vercel (which sets VERCEL=1 during its builds) the Vercel adapter turns the enquiry API into
  // a serverless function and serves everything else as static files. Elsewhere, including local
  // testing (`node ./dist/server/entry.mjs`), the standalone Node server is used.
  adapter: process.env.VERCEL ? vercel() : node({ mode: 'standalone' }),
  integrations: [
    react(),
    ...(site
      ? [
          sitemap({
            filter: (page) => !/\/(404|api)(\/|$)/.test(page),
          }),
        ]
      : []),
  ],
  // The dev toolbar overlays every page; keep the review experience identical to production.
  devToolbar: { enabled: false },
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
  image: { responsiveStyles: true },
  vite: {
    build: { assetsInlineLimit: 2048 },
    // Pre-bundle lazily imported libraries so the dev server never re-optimises mid-session.
    optimizeDeps: {
      include: ['gsap', 'gsap/ScrollTrigger', 'gsap/SplitText', 'lenis', 'three', '@react-spring/web', 'react', 'react-dom', 'react-dom/client'],
    },
  },
});
