import { expect, Page, test as base } from '@playwright/test';

interface Options {
  dir: 'ltr' | 'rtl';
}
interface Fixtures {
  /** Opens a page of the demo in the direction of the project. */
  open: (address: string, theme?: 'light' | 'dark') => Promise<void>;
}

export const test = base.extend<Fixtures & Options>({
  dir: ['ltr', { option: true }],
  open: async ({ page, dir }, use) => {
    const problems: string[] = [];
    page.on('pageerror', ({ message }) => problems.push(message));
    page.on('console', (message) => {
      if (['error', 'warning'].includes(message.type())) problems.push(message.text());
    });
    await use(async (address, theme = 'light') => {
      await page.addInitScript(
        ([settings, mode]) => {
          localStorage.setItem('ngxb-demo', settings);
          localStorage.setItem('ngxb:color-mode', mode);
        },
        [JSON.stringify({ dir }), JSON.stringify({ value: theme })] as const,
      );
      await page.goto(address);
      await expect(page.locator('h1').first()).toBeVisible();
      await expect(page.locator('html')).toHaveAttribute('data-bs-theme', theme);
      await page.evaluate(() => document.fonts.ready);
    });
    expect(problems).toEqual([]);
  },
});

/** Where something is, once it stands still. */
export async function boxOf(page: Page, selector: string) {
  const found = page.locator(selector).first();
  await found.evaluate((element) =>
    Promise.allSettled(element.getAnimations({ subtree: true }).map(({ finished }) => finished)),
  );
  const { x, y, width, height } = (await found.boundingBox())!;
  return { left: x, top: y, right: x + width, bottom: y + height };
}

export async function expectInWindow(page: Page, selector: string): Promise<void> {
  const { left, top, right, bottom } = await boxOf(page, selector);
  const { width, height } = page.viewportSize()!;
  expect(Math.min(left, top), selector).toBeGreaterThanOrEqual(0);
  expect(right, selector).toBeLessThanOrEqual(width);
  expect(bottom, selector).toBeLessThanOrEqual(height);
}

export { expect };
