# Evolve by Ennie — studio website

**evolve.** *by ennie*: Independent Digital Studio · *Beyond the expected.*

This is the production website for Evolve by Ennie, an independent digital studio based in Lagos, Nigeria. It is built with Astro, TypeScript and React islands. Every price, form, test and SEO rule in it comes from the same small set of config files.

---

## Contents

1. [Quick start](#quick-start)
2. [Project structure](#project-structure)
3. [Everyday edits](#everyday-edits): prices, brand details, founder photos, projects, articles
4. [Environment variables](#environment-variables)
5. [Enquiry forms and email](#enquiry-forms-and-email)
6. [SEO and going live](#seo-and-going-live)
7. [Design system and motion](#design-system-and-motion)
8. [Testing](#testing)
9. [Deployment](#deployment)
10. [Known limitations](#known-limitations)
11. [Decisions waiting on the owner](#decisions-waiting-on-the-owner)

---

## Quick start

Requirements: Node 22 or newer (developed on Node 26) and npm.

```bash
npm install
cp .env.example .env          # optional: everything works without it
npm run dev                   # http://localhost:4321
```

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the development server with hot reload. Forms run in **development mode**: submissions are logged to the terminal. |
| `npm run build` | Builds the production site into `dist/`, with static pages plus a Node server for the enquiry API. |
| `npm run preview` | Runs the production build locally (`node ./dist/server/entry.mjs`). |
| `npm run check` | Type-checks `.astro`, `.ts` and `.tsx` files. |
| `npm test` | Unit tests (Vitest) for pricing, the service finder and validation logic. |
| `npm run test:e2e` | End-to-end tests (Playwright). These build the site, start it on port 4323 and test real user journeys. On a new machine, run `npx playwright install chromium` once first. |

## Project structure

```
src/
  config/        site.ts (brand, founder, contact), commerce.ts (payment terms, exclusions),
                 navigation.ts, motion.ts (easing, springs)
  data/          catalogue.ts  ← THE single source of truth for every price
                 services.ts (8 service categories), industries.ts, studio.ts (process, goals, FAQs),
                 configurator.ts (configurator steps), forms.ts (form option lists)
  content/       projects/*.md and insights/*.md (Markdown content collections)
  lib/
    pricing/     engine.ts (estimate maths), money.ts, display.ts, summary.ts (copy/download)
    validation/  enquiry.ts (Zod schemas shared by browser and server)
    email/       mailer.ts (Resend / webhook / development), templates.ts
    seo/         schema.ts (canonical URLs, JSON-LD structured data)
    security/    rate-limit.ts
    finder.ts    rule-based service finder
  components/    brand, layout, navigation, sections, services, pricing, forms, lab, legal, ui
  layouts/       BaseLayout.astro
  pages/         every route, plus api/enquiry.ts and robots.txt.ts
  scripts/       theme, header, cursor, motion (GSAP and Lenis),
                 three/hero-scene.ts + hero-fx.ts + forms.ts + studio.ts (hero), three/metamorphosis.ts (closing),
                 velocity.ts (shared scroll velocity), kinetic.ts (marquees), helix.ts + art/disciplines.ts (pillars),
                 displace.ts (liquid images), lab/gravity.ts + lab/material.ts (Lab)
  lib/art/       flow.ts (streamlines), contours.ts — shared by the WebGL scene and its SVG fallbacks
  styles/        tokens.css, themes.css, base.css, components.css
public/          favicon, brand marks, icons, Open Graph image
tests/unit/      Vitest
tests/e2e/       Playwright
```

### Pages

- Home `/`
- Services: `/services`, plus 8 category pages
- Work: `/work`, plus case studies
- Solutions: `/solutions`, plus 8 industry pages
- `/pricing`, which includes the configurator
- `/service-finder`
- `/about`
- Insights: `/insights`, plus 7 articles
- `/lab`
- `/contact`
- `/start-a-project`
- `/website-review`
- `/faq`
- `/privacy`
- `/terms`
- A custom 404 page

## Everyday edits

### Change a price

All prices live in **`src/data/catalogue.ts`** and nowhere else. Service pages, package comparisons, the pricing index, the configurator, the command palette, exported estimates and the server's proposal check all read from this file. Change a price once and it updates everywhere.

```ts
{ id: 'web-professional', name: 'Professional Website', category: 'websites', kind: 'package',
  billing: 'once', price: prices(ngn(300_000), usd(1_200)), ... }
```

- `ngn(300_000)` means ₦300,000. Amounts are stored internally in kobo or cents, so there are no rounding errors.
- `ngn(150_000, { from: true })` displays as "from ₦150,000". Add `upTo: 250_000` for a price range.
- `usd(...)` is an **independent** international price, not a conversion. If you leave it out, the configurator shows "By quotation" when USD is selected.
- `price: prices(null)` makes an item quote-only.
- `includes: ['brand-logo']` means that item is never charged twice when a package already covers it.
- `group` makes options mutually exclusive, so a visitor can choose only one website grade.
- `availability: 'future'` hides a service from sale while it is still listed as coming soon.

After editing, run `npm test`. The pricing tests catch broken references, such as an `includes` that points to an id that doesn't exist.

### Change brand details, contact channels or the founder's text

Edit **`src/config/site.ts`**.

- **Contact channels.** These come from environment variables (see below). Any channel left empty is simply not shown. Nothing is invented.
- **Founder text.** `founder.statement` and `founder.intro` are drafts. **Please review the wording.** They are deliberately not presented as personal quotes.

### Add founder photography

1. Put optimised images in `public/images/founder/`. Use WebP or AVIF, about 1600 px on the long edge.
2. In `src/config/site.ts`, set the portrait:

   ```ts
   portrait: { src: '/images/founder/portrait.webp', alt: 'Enioluwanimi Oladele, Founder & Creative Director of Evolve by Ennie', width: 1200, height: 1500 },
   ```

   `portraitLandscape` and `portraitMonochrome` work the same way.

The founder's portrait (`public/images/founder/portrait.webp`, 720 × 1080, supplied by the owner) is now in place. If `portrait` is set back to `null`, the site shows abstract brand artwork captioned "Portrait session forthcoming" instead. It never uses a stand-in person. The same `portrait` setting feeds the About page and the homepage founder section, so replacing it in one place updates both.

### Add or update a project

Create or edit a Markdown file in `src/content/projects/`, then fill in the frontmatter.

`status` is required and is always shown to visitors. Its values are `live`, `in-progress`, `concept` and `details-pending`.

There are two projects, both `live`:

- **TY Tech** — https://tytech-1ykr.vercel.app/ (technology retail).
- **Quest Calm** — https://questcalm.vercel.app/ (counselling and wellness).

Their case studies describe only what is visible on the live sites, and each ends with a "What this case study does not claim" section. Screenshots are real captures of the live sites, stored in `src/assets/work/<slug>/` and optimised at build time by `astro:assets`. Each project also has its own art-directed showcase in `src/components/portfolio/showcase/`, mapped by slug in `src/pages/work/[slug].astro`. A project without a showcase falls back to its cover.

To add or update a project:

- Set `cover` to a path relative to the Markdown file (for example `../../assets/work/ty-tech/hero.webp`), and add `coverAlt`. Without a cover, a generated artwork is shown, labelled as a placeholder.
- Add `liveUrl` (and optionally `liveLabel`) only for sites that are genuinely live.
- Add `verifiedResults` **only for outcomes the client has confirmed in writing**.
- Get the client's approval before publishing their case study and screenshots.

### Write an article for The Evolve Journal

Articles live in `src/content/insights/` (the URL stays `/insights`; the navigation calls it **Journal**). Shared helpers are in `src/lib/journal.ts`. Frontmatter:

```yaml
title: …
description: …            # meta description and social cards
category: Design and Branding   # one of the six Journal sections (src/content.config.ts)
topic: Branding           # optional finer label; also chooses the generated cover's motif
published: 2026-12-14
updated: 2026-12-20       # optional
eventDate: 2026-12-14     # optional: for news, the date of the development itself
author: Evolve by Ennie   # or "The Evolve Journal"; no invented individual authors
status: draft             # draft | published (default published)
service: websites         # catalogue category promoted at the end of the article
related: [other-slug]     # optional; otherwise same section, then most recent
cover: butterfly          # optional generated motif: butterfly | mind | memory | tide | tracker
coverAlt: …               # describe the cover when it carries meaning
seoTitle: …               # optional overrides
seoDescription: …
sources:                  # cite every fact, figure and quotation
  - { label: 'Title', url: 'https://…', publisher: 'Publisher', date: '14 Dec 2026' }
```

Quote `publisher` and `date` values that contain a colon, or the whole collection fails to load.

**Drafts.** Draft status is internal and never part of the editorial design. `status: draft` articles appear only on the local development server (`npm run dev`), laid out exactly as they will be published; a small floating "Local review" note (`DraftReview.astro`, rendered only in development) says which pieces await approval. Production builds leave drafts out of every page, the Journal index, the homepage list, related reading, search and the sitemap, so they cannot be reached or indexed. To publish one, change it to `status: published`. Until at least one article is published, a production build shows the Journal as "in preparation" and leaves the homepage's Journal section out.

**Featured story.** `featuredSlug` in `src/lib/journal.ts` names the article that always leads the Journal (currently *The Beauty of Becoming*), however many newer pieces are published. If that article is unavailable, the one marked `featured: true`, then the newest, leads.

**Editorial direction.** The Journal favours a few carefully sourced essays over volume. The Business Edit examines real, well-documented developments in branding, design, technology, marketing and automation, and draws practical lessons from them; it is not general business news. Articles retired in the December 2026 review are kept in `content-archive/`, outside the site, with the reason for each.

Every `##` heading appears in the article's table of contents. Reading time is calculated automatically.

## Environment variables

See **`.env.example`**; every variable is documented there. In summary:

| Variable | Where it's used | Purpose |
| --- | --- | --- |
| `SITE_URL` | build | Production domain. Leave empty until the domain is confirmed. |
| `PUBLIC_CONTACT_EMAIL`, `PUBLIC_CONTACT_PHONE`, `PUBLIC_WHATSAPP_NUMBER`, `PUBLIC_BOOKING_URL` | browser | Contact channels. Each one appears on the site only when set. |
| `PUBLIC_GA4_ID`, `PUBLIC_GSC_VERIFICATION` | browser | Optional analytics and Search Console verification. |
| `RESEND_API_KEY`, `ENQUIRY_TO_EMAIL`, `ENQUIRY_FROM_EMAIL` | server | Email delivery through Resend. |
| `ENQUIRY_WEBHOOK_URL`, `ENQUIRY_WEBHOOK_SECRET` | server | Delivery to a webhook instead of email. |

`PUBLIC_` variables are compiled into the browser bundle, so **never put secrets in them**.

## Enquiry forms and email

There are four forms: project enquiry, free website review, contact, and proposal request (sent from the configurator). All of them post JSON to `POST /api/enquiry`. On every request, the server:

1. Accepts only same-origin, JSON requests no larger than 24 KB.
2. Rate-limits by IP address: 5 submissions per 10 minutes.
3. Validates with the same Zod schemas the browser uses, and returns errors for each field.
4. Rejects bots using a hidden honeypot field and a minimum fill time.
5. For proposals, **recalculates the estimate on the server** from the catalogue. Prices sent by the browser are never trusted.
6. Delivers the enquiry, then returns a reference such as `EBE-261213-K3F9Q`.

How the enquiry is delivered depends on the configuration:

- **Resend.** Sends the owner a notification with `reply-to` set to the visitor, plus a short acknowledgement to the visitor.
  1. Create a Resend account.
  2. Verify your sending domain.
  3. Set the three variables listed above.
- **Webhook.** POSTs `{ reference, receivedAt, enquiry, summary }` to your URL, with an `X-Webhook-Secret` header. This works with Make, Zapier, n8n or a CRM.
- **Development** (`npm run dev` with no provider). The enquiry is logged to the terminal, and the visitor is told plainly that nothing was emailed.
- **Unconfigured production.** The API returns 503, and the form says the enquiry system is being set up. **The site never claims a message was sent unless delivery actually succeeded.**

The forms tell visitors not to send medical or other sensitive information. They are not designed for it.

## SEO and going live

While `SITE_URL` is empty, the site is deliberately invisible to search engines:

- Every page has `noindex`.
- `robots.txt` disallows everything.
- No canonical URLs or sitemap are generated.

This prevents an unconfirmed domain from being indexed.

To go live:

1. Register the domain and confirm it.
2. Set `SITE_URL=https://your-domain` in the hosting environment.
3. Rebuild.

The rebuild turns on:

- Canonical URLs.
- `sitemap-index.xml`.
- A permissive `robots.txt`.
- Absolute Open Graph URLs.
- `index, follow` robots tags.

Structured data is generated in `src/lib/seo/schema.ts`. It covers:

- ProfessionalService (with founder)
- WebSite
- BreadcrumbList
- Service
- Article
- FAQPage

After launch:

1. Verify the site in Google Search Console (`PUBLIC_GSC_VERIFICATION`).
2. Submit the sitemap.
3. Create a Google Business Profile for the Lagos studio.

No page promises rankings.

## Design system and motion

**Palette:**

| Colour | Hex |
| --- | --- |
| Obsidian | `#111113` |
| Warm Ivory | `#F5F1E8` |
| Oxblood | `#651D32` |
| Dusty Rose | `#D6B4BE` |
| Liquid Silver | `#C6C9CF` |

**Type:**

- Space Grotesk (display)
- Instrument Serif (editorial accents)
- Manrope (body)

All fonts are self-hosted through Fontsource.

**Themes.** Dark (the default), light and system. The visitor's choice is saved in `localStorage` under `eve-theme`. Colours are semantic tokens in `src/styles/themes.css`. Sections can switch tone with `.tone-inverse`, `.tone-signature` (oxblood), `.tone-silver` (liquid silver daylight) or `.tone-rose` (dusty rose). Tones live in `src/styles/art.css`; a page that changes tone while scrolling dispatches `evolve:tone` so the header re-reads the colour beneath it.

**Motion ownership** (see `src/config/motion.ts`). Each property has one owner, so animations never conflict:

| System | Used for |
| --- | --- |
| CSS | Hero entrance (protects LCP) and micro-interactions. |
| GSAP + ScrollTrigger | Scroll reveals, line reveals, parallax and the pinned process section (the step in view is highlighted). |
| Lenis | Smooth scrolling, on fine-pointer devices only. |
| Custom spring | Cursor states (default, hover, snap-to-button, labelled action, drag lens), magnetic buttons, the header's nav glide and the floating preview in the work index. |
| React Spring | Transitions inside islands. |
| Three.js | The hero stage (`scripts/three/hero-scene.ts`, effects in `hero-fx.ts`). A liquid-chrome "e" that morphs into a ribbon and a knot and back — dissolving into particles, thinning into a wire cage and imploding with speed lines between forms — a glass prism that refracts it (desktop only), and a single draw call of flowing streamlines and orbits that respond to the pointer and wind into a spiral on scroll. The renderer drops resolution, then the glass, if the frame rate falls. It loads when the browser is idle, pauses off-screen and in hidden tabs, and is skipped with reduced motion, data-saver or low memory. A static SVG of the same lines and a typeset "e" are always in the page, so the hero is complete without it. |
| Scroll velocity | `scripts/velocity.ts` is one smoothed signal read by everything kinetic: hero streaks and warp lines, the marquees (speed, direction, lean, weight), `[data-velocity-skew]` headings, and the closing piece's streams and wingbeat. |
| Kinetic type | `KineticMarquee.astro`: rows that surge, reverse with scroll direction, lean and gain variable-font weight with momentum; outlined words turn to metal under a pointer torch. |
| Metamorphosis | The homepage's closing piece and call to action (`Metamorphosis.astro`): ~18k GPU particles directed by scroll from the "e" into streams of light (with motion trails), a butterfly that follows the cursor, and the "evolve." wordmark. Static line-drawn butterfly and CTA without WebGL or with reduced motion. |
| Helix | On desktop the four disciplines ride a 3D helix (`scripts/helix.ts`): scroll, drag, the rail, buttons or arrow keys turn it; strands drawn behind and in front of the cards. Mobile and reduced motion keep stacked chapters. |
| Canvas 2D | The pillars artwork (`scripts/art/disciplines.ts`): one set of strands that reassembles into a wireframe tower (Build), rings (Grow), a network (Manage) and orbits (Advise) as each chapter scrolls into view. No pinning. Small per-chapter canvases on mobile; a static state with reduced motion. |
| CSS | Header glass that adapts its ink to the section beneath it; scroll-driven details (`animation-timeline`) as progressive enhancement; spring accordions (`::details-content`). |
| Page transitions | `scripts/transition.ts`. Internal link clicks play a short exit choreography chosen by the destination (`variantFor`): streaks for home, columns for services, the clicked image expanding for work, a glass pill for pricing, branching paths for solutions, letterbox bars for about, kinetic type rows for insights, a signal line for contact and start-a-project. The new page is pre-covered by an inline head script (sessionStorage `evolve-pt`, 6 s expiry, 2.4 s CSS failsafe) and plays the matching arrival. Escape or a new click retargets/cancels; back/forward-cache restores clear the overlay; modifier clicks, new tabs, downloads, hashes, external links, `/api/` and files are never intercepted; `data-no-transition` opts a link out. Reduced motion: no interception at all. Overlay parts use the `ptx-` prefix so they can't collide with page classes. |
| Art engine | `scripts/art/`: one Canvas 2D host (`host.ts`) handles DPR, resize, off-screen and hidden-tab pausing, a spring pointer, scroll velocity, an intro curve and progress through an enclosing `[data-art-track]`. Scenes are small modules (`scenes-*.ts`, registered in `scenes.ts`) that read inks from `--art-*` properties, so one scene works on every tone and theme. Any `<canvas data-art="kind">` is mounted automatically; `getArt(canvas)?.setKind('…')` crossfades scenes and `.set(key, value)` passes parameters (the solutions journey's `stage`, the about lenses' `lens`). Reduced motion draws one still frame. |
| Art direction | `src/config/art-direction.ts` gives each service its scene, tone, layout, panel rhythm and chapter word; `PageHero` takes `art`, `tone`, `layout` and `scene`. Scenes by page: services (constellation, then each discipline's scene in the exhibition), service pages (architecture, waves, ink, gallery, pathways, network, mechanism, branches), work (circuit for TY Tech, breath for Quest Calm), solutions (journey), pricing (prism), about (strata, lenses), insights (press, plus build-time SVG covers in `ArticleCover.astro`), contact (signal), start (bloom), review (scan), FAQ (field), lab (orbit), 404 (gravity letters). |
| Signature pieces | Services exhibition (`ServiceExhibition.astro`); per-service tracks with glass panels (`ServiceTrack.astro`); a draggable spatial reel for work (`WorkReel.astro`, keyboard, wheel, buttons, inert inactive plates); the solutions journey tablist (`SolutionJourney.astro`); about lenses and film-strip timeline (`AboutLenses.astro`, `ProcessTimeline.astro`); magazine filter with FLIP and varied treatments on Insights; the services menu's live preview in the header. |
| Cursor | Adds a refracting `lens` state over `[data-cursor-lens]` art. It reads the ground beneath it (`html[data-ground]`: `dark`, `light` or `media`, sampled from the actual background colour, throttled) and switches to obsidian ink on light tones and a dual-tone ring over imagery, so it stays visible everywhere. Fine pointers only; never hides the system cursor's function. |
| Homepage opening | `scripts/home-intro.ts`, `styles/intro.css`, and an inline script in `BaseLayout.astro`. Plays only on the first direct visit to the homepage in a session. The room stays dark while the sculpture forms, then the navigation, headline and buttons assemble into exactly the approved hero (`html.intro` → `intro-go` → `intro-done`). It is never shown with reduced motion, data-saver or low memory, or after a page transition. Any key, press, wheel or touch skips it, even before scripts load; slow or missing WebGL falls back to the normal entrance within 1.5 s; a 5 s failsafe always reveals the page. |
| Sculpture forms | `scripts/three/forms.ts` and `hero-scene.ts`: the "e" (identity) becomes a cube (structure), a heart (empathy) and a butterfly (metamorphosis), then returns. Each change has its own choreography (wire cage, particle melt, cocoon thread, implosion); the butterfly's wings beat while it holds. |
| Shader warm-up | `scripts/three/warm.ts` compiles every material (including the glass's transmission pass) with `compileAsync` before the first frame, so programs never stall the main thread mid-animation. The hero, closing piece and Lab material studio all start only once compiled. |
| Website Development | `WebBuild.astro` (a site built in six scroll-driven acts beside the copy) and `WebBench.astro` ("Studio bench": switch an illustrative site's screen, view, palette, typeface and corners with accessible toggle buttons; sticky preview on mobile). Both use `SiteMock.astro`, an illustrative brand, not client work. |
| Sound | `scripts/sound.ts`. **Off by default.** Nothing is created or played until the visitor presses the speaker button in the header; the choice is saved under `eve-sound`. Synthesised with WebAudio (no files): a soft tick on hover, a low press, an airy sweep during page transitions. |

**Contrast.** Every tone redefines `--fg`, `--fg-2`, `--fg-3` (all at least 4.5:1 against that tone) and `--line-control` (at least 3:1, for input borders, checkboxes and toggle outlines). Use these tokens rather than lowering opacity on text. The e2e suite checks the ratios on every tone in both themes.

**Accessibility and resilience:**

- `prefers-reduced-motion` disables scroll choreography, smooth scrolling and the WebGL scene.
- Reveals only animate opacity, so content stays in the accessibility tree and the tab order.
- A CSS failsafe reveals everything if JavaScript stalls.

The Astro dev toolbar is disabled in `astro.config.mjs` so local review matches production.

## Testing

```bash
npm test            # unit tests: pricing engine, totals, inclusions, schedules, finder rules
npm run test:e2e    # e2e: navigation, every page, 404, robots, command palette, mobile menu,
                    #      theme persistence, configurator totals & currency, form validation,
                    #      honest failure without email provider, API security,
                    #      page transitions (arrival, back/forward, native clicks untouched,
                    #      Escape cancel, keyboard, reduced motion), sound off by default,
                    #      services exhibition, menu preview, work reel, solutions tabs, FAQ,
                    #      homepage opening (skip, return visit, transitions, reduced motion),
                    #      adaptive cursor, contrast tokens, Journal and drafts, studio bench,
                    #      repeated navigation clean-up
npm run check       # types
```

To run the same suite in Firefox, WebKit and iPhone emulation as well, install the engines once (`npx playwright install firefox webkit`) and run `XBROWSER=1 npx playwright test`. These are Playwright's engine builds, not real Safari or physical phones: Playwright's WebKit on Windows has no WebAudio, for example. Check on real devices before launch.

## Deployment

The site needs a Node runtime for one route, `/api/enquiry`. Everything else is prerendered static HTML.

- **Node host** (Render, Railway, Fly.io, a VPS):
  1. Run `npm ci && npm run build`.
  2. Start it with `node ./dist/server/entry.mjs`.
  3. Set `HOST=0.0.0.0` and `PORT` as your host requires.
- **Vercel or Netlify:**
  1. Replace the adapter in `astro.config.mjs` with `@astrojs/vercel` or `@astrojs/netlify`.
  2. Keep `output: 'static'`. The API route already opts out of prerendering.

In both cases, set the environment variables in the host's dashboard. Nothing has been deployed, and no domain or paid service has been purchased.

## Known limitations

- **In-memory rate limiter.** It resets on restart, and isn't shared between instances. For multi-instance or serverless hosting, swap `src/lib/security/rate-limit.ts` for a Redis or Upstash store.
- **Enquiries aren't stored.** The site keeps no database: enquiries exist only in email or webhook delivery. Use the webhook to log them to a CRM or spreadsheet.
- **Project content is pending.** All case studies are `details-pending`, with generated covers, until client approval and real imagery arrive.
- **Founder photography.** One portrait is in place (720 × 1080). A larger original (about 1600 px tall) would look sharper on high-density screens; landscape and monochrome variants fall back to it.
- **Legal pages are drafts.** Privacy and Terms are clearly labelled as drafts for professional legal review.
- **The Three.js chunk is large** (over 500 kB). It is lazy-loaded and never blocks first paint.
- **Open Graph image.** `public/og/default.png` is a single shared image. Per-page images can be passed through the layout's `image` prop.

## Decisions waiting on the owner

1. **Domain.** Confirm and register it, then set `SITE_URL`.
2. **Contact details.** Confirm the public email, phone, WhatsApp number and booking link.
3. **Social profiles.** Add them to `site.social` in `src/config/site.ts`. The list is currently empty, so none are shown.
4. **Email delivery.** Choose Resend or a webhook, and verify a sending domain.
5. **International prices.** Review the USD prices in the catalogue. Several services are set to "By quotation".
6. **Projects.** Get client approval for each case study, imagery, live links and any verified results.
7. **Founder copy and photography.** Review `founder.statement` and `founder.intro`. Optionally supply a higher-resolution portrait and landscape or monochrome variants.
8. **Legal.** Have the Privacy and Terms drafts reviewed, including how Nigeria's data-protection law applies.
9. **Analytics.** Decide whether to enable GA4. If you do, consider adding a cookie notice and update the privacy notice.
10. **Journal drafts.** All five Journal articles are `status: draft`, awaiting your review on the local server. Check them, and their sources, before publishing.
11. **Healthcare work.** Any system that handles patient data needs its regulatory requirements confirmed before it is built. The site makes no compliance claims.
