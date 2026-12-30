import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests run against the production build (`astro build` + Node server)
 * on a dedicated port, so the in-memory rate limiter starts fresh each run.
 */
const PORT = 4323;

export default defineConfig({
  testDir: './tests/e2e',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    { name: 'mobile', use: { ...devices['Pixel 7'] }, grep: /@mobile/ },
    // Other engines, on request: XBROWSER=1 npx playwright test (needs `npx playwright install firefox webkit`).
    // These are Playwright's engine builds under emulation, not real Safari, Firefox or physical devices.
    ...(process.env.XBROWSER
      ? [
          { name: 'firefox', use: { ...devices['Desktop Firefox'], viewport: { width: 1440, height: 900 } } },
          { name: 'webkit', use: { ...devices['Desktop Safari'], viewport: { width: 1440, height: 900 } } },
          { name: 'iphone', use: { ...devices['iPhone 14'] }, grep: /@mobile/ },
        ]
      : []),
  ],
  webServer: {
    command: 'npm run build && node ./dist/server/entry.mjs',
    url: `http://127.0.0.1:${PORT}/`,
    env: { HOST: '127.0.0.1', PORT: String(PORT) },
    reuseExistingServer: false,
    timeout: 180_000,
  },
});
