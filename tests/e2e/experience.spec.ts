import { expect, test, type Page } from '@playwright/test';

/**
 * The immersive layer: page transitions, optional sound and the signature interactions.
 * Each test checks that the experience works and that native behaviour (modifier clicks,
 * back/forward, reduced motion, keyboard) is never taken over.
 */

/** Dispatches a click on the first link matching `selector` and reports whether the transition layer claimed it. */
type ClickInit = { button?: number; ctrlKey?: boolean; metaKey?: boolean; shiftKey?: boolean; altKey?: boolean };
async function claimed(page: Page, selector: string, init: ClickInit = {}) {
  return page.evaluate(
    ({ selector, init }) => {
      const a = document.querySelector<HTMLAnchorElement>(selector);
      if (!a) throw new Error(`no link ${selector}`);
      let prevented = false;
      // Runs after the document-level transition listener; always stops the real navigation.
      const probe = (e: Event) => {
        prevented = e.defaultPrevented;
        e.preventDefault();
      };
      window.addEventListener('click', probe, { once: true });
      a.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, button: 0, ...init }));
      // Undo any exit the transition began, so the page stays put.
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      return prevented;
    },
    { selector, init },
  );
}

test.describe('page transitions', () => {
  test('a navigation plays the transition and lands cleanly on the destination', async ({ page }) => {
    await page.goto('/services');
    await page.getByRole('navigation', { name: /primary/i }).getByRole('link', { name: 'Pricing' }).click();
    // The exit layer appears immediately…
    await expect(page.locator('.pt')).toBeAttached();
    await expect(page).toHaveURL(/\/pricing$/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    // …and nothing of it is left once the arrival has played.
    await expect(page.locator('html')).not.toHaveClass(/pt-cover|pt-leaving/, { timeout: 4000 });
    await expect(page.locator('.pt')).toHaveCount(0, { timeout: 4000 });
  });

  test('back and forward restore pages without a stale overlay', async ({ page }) => {
    await page.goto('/about');
    await page.getByRole('navigation', { name: /primary/i }).getByRole('link', { name: 'Journal' }).click();
    await expect(page).toHaveURL(/\/insights$/);
    await page.goBack();
    await expect(page).toHaveURL(/\/about$/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.locator('html')).not.toHaveClass(/pt-leaving/, { timeout: 4000 });
    await expect(page.locator('.pt')).toHaveCount(0, { timeout: 4000 });
    await page.goForward();
    await expect(page).toHaveURL(/\/insights$/);
    await expect(page.locator('.pt')).toHaveCount(0, { timeout: 4000 });
  });

  test('native link behaviour is left alone', async ({ page }) => {
    await page.goto('/faq');
    const internal = 'header a[href="/pricing"]';
    expect(await claimed(page, internal)).toBe(true);
    expect(await claimed(page, internal, { ctrlKey: true })).toBe(false);
    expect(await claimed(page, internal, { metaKey: true })).toBe(false);
    expect(await claimed(page, internal, { shiftKey: true })).toBe(false);
    expect(await claimed(page, internal, { button: 1 })).toBe(false);
    // In-page anchors (the skip link) keep their native jump.
    expect(await claimed(page, 'a[href^="#"]')).toBe(false);
  });

  test('Escape cancels a transition before it commits', async ({ page }) => {
    await page.goto('/faq');
    await page.evaluate(() => {
      document.querySelector<HTMLAnchorElement>('header a[href="/work"]')!.click();
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    });
    await page.waitForTimeout(1200);
    await expect(page).toHaveURL(/\/faq$/);
    await expect(page.locator('html')).not.toHaveClass(/pt-leaving/);
  });

  test('keyboard activation navigates through the transition', async ({ page }) => {
    await page.goto('/faq');
    await page.locator('header a[href="/solutions"]').focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/solutions$/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });
});

test('transition styles never leak into the approved homepage', async ({ page }) => {
  // The overlay's parts are namespaced (ptx-*); the homepage partnerships list uses pt-* names of its own.
  await page.goto('/');
  const row = page.locator('section.partners .pt-row').first();
  await expect(row).toBeAttached();
  const size = await row.evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(size).toBeLessThan(30);
  await expect(page.locator('.pt')).toHaveCount(0);
});

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });

  test('links are not intercepted and pages arrive uncovered', async ({ page }) => {
    await page.goto('/services');
    expect(await claimed(page, 'header a[href="/pricing"]')).toBe(false);
    await page.getByRole('navigation', { name: /primary/i }).getByRole('link', { name: 'Pricing' }).click();
    await expect(page).toHaveURL(/\/pricing$/);
    await expect(page.locator('html')).not.toHaveClass(/pt-cover/);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });
});

test.describe('sound', () => {
  test('is off by default, creates no audio until chosen, and remembers the choice', async ({ page }) => {
    await page.addInitScript(() => {
      (window as unknown as { __audio: number }).__audio = 0;
      const Native = window.AudioContext;
      if (!Native) return;
      window.AudioContext = class extends Native {
        constructor(...args: ConstructorParameters<typeof AudioContext>) {
          super(...args);
          (window as unknown as { __audio: number }).__audio++;
        }
      } as typeof AudioContext;
    });
    await page.goto('/faq');
    // Playwright's WebKit build for Windows ships without WebAudio; the toggle must still work.
    const hasAudio = await page.evaluate(() => typeof window.AudioContext === 'function');
    const toggle = page.locator('[data-sound-toggle]').first();
    await expect(toggle).toHaveAttribute('aria-pressed', 'false');
    // Hovering and pressing interactive elements stays silent.
    await page.getByRole('navigation', { name: /primary/i }).getByRole('link', { name: 'Work' }).hover();
    expect(await page.evaluate(() => (window as unknown as { __audio: number }).__audio)).toBe(0);

    await toggle.click();
    await expect(toggle).toHaveAttribute('aria-pressed', 'true');
    if (hasAudio) expect(await page.evaluate(() => (window as unknown as { __audio: number }).__audio)).toBe(1);
    await page.reload();
    await expect(page.locator('[data-sound-toggle]').first()).toHaveAttribute('aria-pressed', 'true');
    await page.locator('[data-sound-toggle]').first().click();
    await expect(page.locator('[data-sound-toggle]').first()).toHaveAttribute('aria-pressed', 'false');
  });
});

test.describe('signature interactions', () => {
  test('the services exhibition changes room on hover and focus', async ({ page }) => {
    await page.goto('/services');
    const exhibit = page.locator('[data-exhibit]');
    const social = page.locator('.ex-item[data-room="social"] .ex-link');
    await social.scrollIntoViewIfNeeded();
    await social.hover();
    await expect(exhibit).toHaveClass(/tone-rose/);
    await expect(page.locator('[data-cap-name]')).toHaveText(/Social/i);
    await page.locator('.ex-item[data-room="seo"] .ex-link').focus();
    await expect(exhibit).toHaveClass(/tone-silver/);
  });

  test('the services menu previews each discipline', async ({ page }) => {
    await page.goto('/about');
    // On a mouse the panel opens on hover intent; wait for it rather than racing a click.
    const trigger = page.locator('[aria-controls="services-panel"]');
    await trigger.hover();
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    const link = page.locator('#services-panel [data-preview="ink"]');
    await link.hover();
    await expect(page.locator('[data-mp-name]')).toHaveText(/Branding/);
  });

  test('the work reel moves with the keyboard and buttons', async ({ page }) => {
    await page.goto('/work');
    const n = page.locator('[data-reel-n]');
    await expect(n).toHaveText('01');
    await page.locator('[data-reel-stage]').focus();
    await page.keyboard.press('ArrowRight');
    await expect(n).toHaveText('02');
    await expect(page.locator('[data-reel-live]')).not.toBeEmpty();
    // Bring the button fully into view as a visitor would (it can sit on the fold's last pixel).
    const prev = page.locator('[data-reel-prev]');
    await prev.evaluate((el) => el.scrollIntoView({ block: 'center' }));
    await prev.click();
    await expect(n).toHaveText('01');
  });

  test('the solutions journey is a keyboard-operable tablist', async ({ page }) => {
    await page.goto('/solutions');
    const tabs = page.getByRole('tablist', { name: /Business situations/i }).getByRole('tab');
    await expect(tabs).toHaveCount(6);
    await tabs.nth(3).click();
    await expect(tabs.nth(3)).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tabpanel')).toHaveCount(1);
    await page.keyboard.press('ArrowRight');
    await expect(tabs.nth(4)).toBeFocused();
    await expect(tabs.nth(4)).toHaveAttribute('aria-selected', 'true');
  });

  test('FAQ answers open from the keyboard', async ({ page }) => {
    await page.goto('/faq');
    const first = page.locator('main details').first();
    await first.locator('summary').focus();
    await page.keyboard.press('Enter');
    await expect(first).toHaveAttribute('open', '');
  });

  test('@mobile the work reel and journey work on a phone', async ({ page }) => {
    await page.goto('/work');
    await page.locator('[data-reel-next]').click();
    await expect(page.locator('[data-reel-n]')).toHaveText('02');
    await page.goto('/solutions');
    await page.getByRole('tab').nth(1).click();
    await expect(page.getByRole('tab').nth(1)).toHaveAttribute('aria-selected', 'true');
  });
});
