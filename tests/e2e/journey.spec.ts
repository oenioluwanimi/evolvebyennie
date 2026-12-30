import { expect, test, type Page } from '@playwright/test';

/**
 * This round's additions: the homepage opening, the adaptive cursor, contextual colour tokens,
 * The Evolve Journal, the Website Development bench, and clean-up across navigations.
 *
 * Note: headless Chromium here renders WebGL in software, so the 3D scene correctly declines to
 * run (see capability.ts). These tests therefore exercise the opening's page conductor and its
 * fallbacks; the filmed version is reviewed with a hardware GPU separately.
 */

const introState = (page: Page) =>
  page.evaluate(() => ['intro', 'intro-go', 'intro-done'].filter((c) => document.documentElement.classList.contains(c)).join(' '));

test.describe('homepage opening', () => {
  test('a first visit opens with the sequence and always ends on the approved hero', async ({ page }) => {
    await page.goto('/', { waitUntil: 'commit' });
    await expect.poll(() => introState(page)).toContain('intro');
    await expect.poll(() => introState(page), { timeout: 6000 }).toBe('intro-done');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('link', { name: /let.s evolve together/i })).toBeVisible();
    await expect(page.getByRole('navigation', { name: /primary/i })).toBeVisible();
  });

  test('a return to the homepage in the same session does not replay it', async ({ page }) => {
    await page.goto('/');
    await expect.poll(() => introState(page), { timeout: 6000 }).toBe('intro-done');
    await page.goto('/faq');
    await page.goto('/');
    expect(await introState(page)).not.toContain('intro-go');
    expect(await page.evaluate(() => document.documentElement.classList.contains('intro'))).toBe(false);
  });

  test('a key press interrupts it and reveals the page at once', async ({ page }) => {
    await page.goto('/', { waitUntil: 'commit' });
    await expect.poll(() => introState(page)).toContain('intro');
    await page.keyboard.press('Space');
    await expect.poll(() => introState(page), { timeout: 1500 }).toBe('intro-done');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('arriving through a page transition never plays it', async ({ page }) => {
    await page.goto('/faq');
    await page.locator('.site-header a[href="/"]').first().click();
    await expect(page).toHaveURL(/\/$/);
    expect(await page.evaluate(() => document.documentElement.classList.contains('intro'))).toBe(false);
  });

  test.describe('with reduced motion', () => {
    test.use({ reducedMotion: 'reduce' });
    test('there is no sequence at all', async ({ page }) => {
      await page.goto('/');
      expect(await introState(page)).toBe('');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    });
  });
});

test.describe('command palette', () => {
  test('a click on the search button before hydration is honoured', async ({ page }) => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.locator('[data-palette-open]').first().click();
    await expect(page.getByRole('dialog')).toBeVisible({ timeout: 10_000 });
    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog')).toBeHidden();
  });
});

test.describe('adaptive cursor', () => {
  const ground = (page: Page) => page.evaluate(() => document.querySelector<HTMLElement>('.cursor')?.dataset.ground);
  test('reads the ground beneath it on dark, light and tinted surfaces', async ({ page }) => {
    await page.goto('/pricing');
    await expect(page.locator('html.has-cursor')).toHaveCount(1);
    await page.mouse.move(700, 300);
    await page.mouse.move(720, 320, { steps: 4 });
    const first = await ground(page);
    expect(['dark', 'light', 'media']).toContain(first);
    // The configurator sits on the silver tone: a light ground, where ivory ink would vanish.
    const cfg = page.locator('.cfg-head');
    await cfg.scrollIntoViewIfNeeded();
    const box = (await cfg.boundingBox())!;
    await page.mouse.move(box.x + box.width / 2, box.y + box.height + 12, { steps: 6 });
    await expect.poll(() => ground(page)).toBe('light');
    const ink = await page.evaluate(() => getComputedStyle(document.querySelector('.cursor-dot')!).backgroundColor);
    expect(ink).toBe('rgb(17, 17, 19)');
  });
});

test.describe('contextual colour tokens', () => {
  const ratio = (page: Page, cls: string, token: string) =>
    page.evaluate(
      ({ cls, token }) => {
        const el = document.createElement('div');
        el.className = cls;
        el.style.cssText = `background: var(--bg); color: var(${token})`;
        document.body.append(el);
        const cv = document.createElement('canvas').getContext('2d')!;
        const rgb = (c: string, base?: number[]) => {
          cv.clearRect(0, 0, 1, 1);
          if (base) {
            cv.fillStyle = `rgb(${base.join(',')})`;
            cv.fillRect(0, 0, 1, 1);
          }
          cv.fillStyle = c;
          cv.fillRect(0, 0, 1, 1);
          return Array.from(cv.getImageData(0, 0, 1, 1).data.slice(0, 3));
        };
        const cs = getComputedStyle(el);
        const bg = rgb(cs.backgroundColor);
        const fg = rgb(cs.color, bg);
        el.remove();
        const lum = (c: number[]) => {
          const [r, g, b] = c.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
          return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
        };
        const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
        return (a! + 0.05) / (b! + 0.05);
      },
      { cls, token },
    );

  for (const theme of ['dark', 'light'] as const) {
    test(`text tokens meet 4.5:1 and control lines 3:1 on every tone (${theme})`, async ({ page }) => {
      await page.addInitScript((t) => localStorage.setItem('eve-theme', t), theme);
      await page.goto('/faq');
      for (const tone of ['', 'tone-inverse', 'tone-signature', 'tone-silver', 'tone-rose']) {
        for (const t of ['--fg', '--fg-2', '--fg-3']) expect(await ratio(page, tone, t), `${tone || 'base'} ${t}`).toBeGreaterThanOrEqual(4.5);
        expect(await ratio(page, tone, '--line-control'), `${tone || 'base'} --line-control`).toBeGreaterThanOrEqual(3);
      }
    });
  }
});

test.describe('The Evolve Journal', () => {
  // The five approved articles are published (December 2026); the pieces retired in the editorial
  // review must never come back in a production build.
  const published = ['the-beauty-of-becoming', 'why-human-creativity-still-matters', 'the-business-of-being-remembered', 'the-cost-of-standing-still', 'dominos-honest-turnaround'];
  const retired = ['nigeria-single-window-exports', 'website-cost-nigeria', 'automated-follow-ups', 'healthcare-digital-presence', 'instagram-is-not-enough', 'local-seo-small-business', 'signs-you-need-a-redesign', 'why-website-maintenance-matters'];

  test('the index presents the journal, its filters, and a graceful state before anything is published', async ({ page }) => {
    await page.goto('/insights');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('The Evolve');
    await expect(page.getByText('Perspectives on design, technology, business and the art of becoming.')).toBeVisible();
    const filters = page.getByRole('group', { name: /filter by topic/i });
    await expect(filters.getByRole('button', { name: /^All/ })).toHaveAttribute('aria-pressed', 'true');
    const count = await page.locator('a[href^="/insights/"]').count();
    if (count === 0) {
      await expect(page.locator('[data-empty]')).toBeVisible();
      return;
    }
    const section = filters.getByRole('button').nth(1);
    await section.click();
    await expect(section).toHaveAttribute('aria-pressed', 'true');
  });

  test('the published articles are live, the featured story leads, and retired pieces stay gone', async ({ page, request }) => {
    for (const slug of published) expect((await request.get(`/insights/${slug}`)).status(), slug).toBe(200);
    for (const slug of retired) expect((await request.get(`/insights/${slug}`)).status(), slug).toBe(404);
    await page.goto('/insights');
    await expect(page.locator('.lead')).toHaveAttribute('href', '/insights/the-beauty-of-becoming');
    await expect(page.getByRole('button', { name: /^All/ })).toContainText(String(published.length));
    for (const path of ['/insights', '/']) {
      await page.goto(path);
      await expect(page.getByText(/Draft|Local review|pending approval/)).toHaveCount(0);
      for (const slug of retired) await expect(page.locator(`a[href="/insights/${slug}"]`)).toHaveCount(0);
    }
  });

  test('an article carries its byline, structured data and onward reading', async ({ page }) => {
    await page.goto('/insights');
    const first = page.locator('a[href^="/insights/"]').first();
    test.skip((await first.count()) === 0, 'No article is published yet: every piece awaits approval.');
    const href = (await first.getAttribute('href'))!;
    await page.goto(href);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('.art-author')).toHaveText(/Evolve by Ennie|The Evolve Journal/);
    const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
    const article = ld.map((s) => JSON.parse(s)).flat().find((j) => j['@type'] === 'Article');
    expect(article.author['@type']).toBe('Organization');
    await expect(page.locator('meta[property="article:section"]')).toHaveAttribute('content', article.articleSection);
    const next = page.locator('.insights-list a.il-row').first();
    if (await next.count()) {
      const to = await next.getAttribute('href');
      expect(to).not.toBe(href);
      await next.click();
      await expect(page).toHaveURL(new RegExp(`${to}$`));
    }
  });
});

test.describe('about: our philosophy', () => {
  test('presents five principles, each choosable, with the artwork following', async ({ page }) => {
    await page.goto('/about');
    const section = page.locator('[data-lenses]');
    await expect(section.getByText('Our philosophy')).toBeVisible();
    await expect(section.getByRole('heading', { level: 2 })).toHaveText('Beyond aesthetics. Beyond technology.');
    await expect(section.getByText('Five principles that shape everything we create.')).toBeVisible();
    const names = ['Creative intelligence', 'Human understanding', 'Technological curiosity', 'Strategic thinking', 'Continuous evolution'];
    const buttons = section.locator('[data-lens-btn]');
    await expect(buttons).toHaveText(names.map((n, i) => new RegExp(`0${i + 1}\\s*${n}`)));
    await buttons.nth(4).click();
    await expect(buttons.nth(4)).toHaveAttribute('aria-pressed', 'true');
    await expect(buttons.nth(0)).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByText(/Five lenses|multidisciplinary perspective/i)).toHaveCount(0);
  });
});

test.describe('website development', () => {
  test('the studio bench restyles the illustrative site with accessible toggles', async ({ page }) => {
    await page.goto('/services/website-development');
    const bench = page.locator('[data-bench]');
    await bench.scrollIntoViewIfNeeded();
    const mock = bench.locator('[data-mock]');
    for (const [group, name, key, value] of [
      ['Screen', 'Phone', 'device', 'phone'],
      ['View', 'Layers', 'state', 'layers'],
      ['Palette', 'Obsidian', 'palette', 'obsidian'],
      ['Typeface', 'Serif', 'type', 'serif'],
      ['Corners', 'Sharp', 'corners', 'sharp'],
    ] as const) {
      const button = bench.getByRole('group', { name: group }).getByRole('button', { name });
      await button.click();
      await expect(button).toHaveAttribute('aria-pressed', 'true');
      await expect(mock).toHaveAttribute(`data-${key}`, value);
    }
    await expect(bench.locator('[data-mock-size]')).toHaveText('390');
    // Prices and links on the page are untouched.
    await expect(page.locator('#prices')).toBeVisible();
  });
});

test.describe('clean-up', () => {
  test('repeated navigation leaves no duplicated layers or errors behind', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto('/');
    const count = () => page.evaluate(() => ({ canvases: document.querySelectorAll('canvas').length, cursors: document.querySelectorAll('.cursor').length, overlays: document.querySelectorAll('body > .pt').length }));
    const before = await count();
    for (let i = 0; i < 3; i++) {
      await page.goto('/faq');
      await page.goBack();
      await expect(page).toHaveURL(/\/$/);
    }
    expect(await count()).toEqual(before);
    expect(errors).toEqual([]);
  });
});
