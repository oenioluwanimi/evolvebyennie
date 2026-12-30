import { expect, test } from '@playwright/test';

test.describe('navigation', () => {
  test('home page renders the brand promise and primary navigation', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/Evolve by Ennie/);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/Beyond the expected/i);
    const nav = page.getByRole('navigation', { name: /primary/i });
    await expect(nav.getByRole('link', { name: 'Pricing' })).toBeVisible();
  });

  test('a visitor can travel from home to a service page and on to pricing', async ({ page }) => {
    await page.goto('/services');
    await page.locator('main').getByRole('link', { name: /Website development/i }).first().click();
    await expect(page).toHaveURL(/\/services\/website-development$/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await page.goto('/pricing');
    await expect(page.getByRole('navigation', { name: 'Configurator steps' })).toBeVisible();
  });

  test('every key page responds and has exactly one h1', async ({ page }) => {
    test.slow(); // fifteen full pages in one test
    for (const path of ['/', '/services', '/pricing', '/solutions', '/work', '/about', '/insights', '/lab', '/contact', '/start-a-project', '/website-review', '/faq', '/privacy', '/terms', '/service-finder']) {
      const res = await page.goto(path);
      expect(res?.status(), path).toBe(200);
      await expect(page.locator('h1'), path).toHaveCount(1);
    }
  });

  test('unknown pages return a branded 404', async ({ page }) => {
    const res = await page.goto('/this-page-does-not-exist');
    expect(res?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toContainText(/evolved/i);
    await expect(page.getByRole('link', { name: /Back to home/i })).toBeVisible();
  });

  test('robots.txt blocks indexing until the domain is confirmed', async ({ request }) => {
    const res = await request.get('/robots.txt');
    expect(await res.text()).toContain('Disallow: /');
  });

  test('command palette opens from the homepage, even when asked for before it hydrates', async ({ page }) => {
    // On the homepage, with its 3D scene and opening sequence. The shortcut is pressed at once:
    // a request made before the island hydrates is queued and honoured when it does.
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.keyboard.press('Control+k');
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible({ timeout: 10_000 });
    await expect(dialog.getByRole('combobox')).toBeFocused();
    await page.keyboard.type('pricing');
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/pricing/);
  });

  test('mobile menu opens, lists pages and closes with Escape @mobile', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'mobile only');
    await page.goto('/');
    await page.getByRole('button', { name: /menu/i }).click();
    const menu = page.locator('#mobile-menu');
    await expect(menu).toBeVisible();
    await expect(menu.getByRole('link', { name: 'Pricing' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
  });
});
