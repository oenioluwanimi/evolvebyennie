import { expect, test } from '@playwright/test';

const live = (page: import('@playwright/test').Page) => page.locator('.cfg-aside [aria-live="polite"]');

test.describe('pricing configurator', () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => localStorage.removeItem('eve-configurator-v1'));
  });

  test('a preselected website grade produces the published price', async ({ page }) => {
    await page.goto('/pricing?items=web-professional#configurator');
    await expect(live(page)).toContainText('₦300,000');
  });

  test('items already included in a package are never charged twice', async ({ page }) => {
    await page.goto('/pricing?items=brand-professional,brand-logo#configurator');
    await expect(page.locator('.cfg-aside')).toContainText(/Brand/);
    const withLogo = await live(page).textContent();
    await page.goto('/pricing?items=brand-professional#configurator');
    await expect(live(page)).toHaveText(withLogo ?? '');
  });

  test('switching currency shows the separate international price list', async ({ page }) => {
    await page.goto('/pricing?items=web-professional#configurator');
    await page.locator('.cfg-aside .currency-opt', { hasText: 'USD' }).click();
    await expect(live(page)).toContainText('$');
  });

  test('selecting an option updates the total', async ({ page }) => {
    await page.goto('/pricing#configurator');
    await page.locator('.cfg-rail button').nth(1).click();
    await page.getByRole('radio', { name: /Essential Website/ }).check({ force: true });
    await expect(live(page)).toContainText('₦150,000');
  });
});
