import { expect, test } from '@playwright/test';

test.describe('theme', () => {
  test('opens in dark mode by default', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  });

  test('the toggle switches theme and the choice persists', async ({ page }) => {
    // The homepage's WebGL scenes run in software in headless Chrome: allow it time.
    test.slow();
    await page.goto('/');
    await page.locator('header [data-theme-toggle]').first().click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await page.goto('/about');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    expect(await page.evaluate(() => localStorage.getItem('eve-theme'))).toBe('light');
  });
});
