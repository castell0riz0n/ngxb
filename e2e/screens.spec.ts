import type { Page } from '@playwright/test';
import { expect, test } from './demo';

interface Screen {
  name: string;
  address: string;
  /** What is in the picture. */
  part: string;
  before?: (page: Page) => Promise<unknown>;
}

const scale = (name: string) => (page: Page) =>
  page.locator('app-scales-example').getByRole('button', { name, exact: true }).click();

const SCREENS: Screen[] = [
  // With 0, 1 and 12 chips, in both directions.
  { name: 'multiselect', address: '/multiselect', part: 'app-lines-example' },
  { name: 'calendars', address: '/datepicker', part: 'app-four-calendars-example' },
  ...['Gregorian', 'Jalali', 'Hijri', 'Hebrew'].map((name) => ({
    name: `scheduler-${name.toLowerCase()}`,
    address: '/scheduler',
    part: 'app-calendars-example',
    before: (page: Page) =>
      page.locator('app-calendars-example').getByRole('button', { name, exact: true }).click(),
  })),
  ...['month-grid', '6h', '2h'].map((name) => ({
    name: `timeline-${name}`,
    address: '/timeline',
    part: 'app-scales-example',
    before: scale(name),
  })),
  { name: 'timeline-down', address: '/timeline', part: 'app-vertical-example' },
  // Persian and English in one text.
  { name: 'markdown', address: '/markdown', part: 'app-markdown-directions-example' },
  { name: 'rich-editor', address: '/rich-editor', part: 'app-rich-editor-basic-example' },
  { name: 'progress', address: '/progress', part: 'app-progress-circular-example' },
  {
    name: 'fab',
    address: '/fab',
    part: 'app-menu-example',
    before: (page) => page.getByRole('button', { name: 'Add something' }).click(),
  },
  {
    name: 'context-menu',
    address: '/context-menu',
    part: '.menu:popover-open, dialog[open]',
    before: async (page) => {
      await page.locator('app-basic-example li').first().focus();
      await page.keyboard.press('Shift+F10');
    },
  },
  {
    name: 'select-open',
    address: '/select',
    part: '.menu:popover-open, dialog[open]',
    before: (page) => page.locator('#class').click(),
  },
];

for (const theme of ['light', 'dark'] as const) {
  for (const { name, address, part, before } of SCREENS) {
    test(`${name}, ${theme}`, async ({ page, open }) => {
      test.skip(theme === 'dark' && test.info().project.name !== 'desktop-ltr', 'Once is enough.');
      await page.clock.setFixedTime(new Date('2026-12-21T10:00:00Z'));
      await open(address, theme);
      await before?.(page);
      await page.mouse.move(0, 0);
      await expect(page.locator(part).first()).toHaveScreenshot(`${name}-${theme}.png`, {
        maxDiffPixelRatio: 0.002,
      });
    });
  }
}
