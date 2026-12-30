import { expect, test } from '@playwright/test';

test.describe('forms', () => {
  test('empty submission shows accessible inline errors', async ({ page }) => {
    await page.goto('/contact');
    const form = page.locator('form.ef-form');
    await form.getByRole('button', { name: /Send message/ }).click();
    await expect(form.locator('[aria-invalid="true"]').first()).toBeVisible();
    await expect(form.locator('[aria-invalid="true"]').first()).toBeFocused();
    await expect(form).toContainText('Please tell us your name.');
  });

  test('never claims success when delivery is not configured', async ({ page }) => {
    await page.goto('/contact');
    const form = page.locator('form.ef-form');
    await page.waitForTimeout(3000); // behave like a human, past the fast-fill check
    await form.getByLabel('Full name').fill('Test Visitor');
    await form.getByLabel('Email').fill('visitor@example.com');
    await form.getByLabel(/Subject/).fill('Hello');
    await form.getByLabel(/Message/).fill('This is an end-to-end test message.');
    await form.getByRole('checkbox').check();
    await form.getByRole('button', { name: /Send message/ }).click();
    await expect(page.getByRole('alert')).toContainText('Not sent.');
    // With no email provider configured, production must say so honestly (HTTP 503).
    await expect(page.getByRole('alert')).toContainText('being set up');
    await expect(page.locator('.ef-done')).toHaveCount(0);
  });

  test('the API validates, rejects cross-site posts and refuses other methods', async ({ request, baseURL }) => {
    const bad = await request.post('/api/enquiry', { data: { type: 'contact', name: 'x' }, headers: { Origin: baseURL! } });
    expect(bad.status()).toBe(422);
    expect((await bad.json()).fieldErrors).toBeTruthy();

    const foreign = await request.post('/api/enquiry', { data: { type: 'contact' }, headers: { Origin: 'https://evil.example' } });
    expect(foreign.status()).toBe(403);

    const get = await request.get('/api/enquiry');
    expect(get.status()).toBe(405);
  });
});
