import { defineConfig } from '@playwright/test';

/** Screenshots are only compared in Playwright's container, see e2e/container.mjs. */
const isInContainer = process.env['PLAYWRIGHT_BROWSERS_PATH'] === '/ms-playwright';
const desktop = { viewport: { width: 1280, height: 800 } };

/** The built demo in Chromium. What a component does by itself is tested beside it. */
export default defineConfig<{ dir: 'ltr' | 'rtl' }>({
  testDir: 'e2e',
  outputDir: 'tmp/e2e',
  snapshotPathTemplate: 'e2e/screens/{projectName}/{arg}{ext}',
  ignoreSnapshots: !isInContainer,
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  retries: process.env['CI'] ? 2 : 0,
  reporter: [['list'], ['html', { outputFolder: 'tmp/e2e-report', open: 'never' }]],
  use: {
    baseURL: 'http://127.0.0.1:4390',
    locale: 'en-GB',
    timezoneId: 'Europe/Berlin',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop-ltr', use: { ...desktop, dir: 'ltr' } },
    { name: 'desktop-rtl', use: { ...desktop, dir: 'rtl' } },
    {
      name: 'mobile',
      use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, dir: 'ltr' },
    },
  ],
  webServer: {
    command: 'node e2e/serve.mjs',
    url: 'http://127.0.0.1:4390',
    reuseExistingServer: !process.env['CI'],
  },
});
