import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from './demo';

/** Bootstrap's own pairs of colours that are too close. They are in the README of the library. */
const BOOTSTRAP_COLORS = [
  ['#ffffff', '#0087fe'],
  ['#0087fe', '#ffffff'],
  ['#ffffff', '#00b15a'], // .theme-success
  ['#008c45', '#ffffff'], // .btn-outline.theme-success
  ['#008ec4', '#ffffff'], // .btn-outline.theme-info
  ['#a87700', '#ffffff'], // .btn-outline.theme-warning
].map(String);

// Whole pages. Each component is tested by itself, and open, beside its code.
const PAGES = [
  ...['', 'school', 'school/desk', 'school/enrol', 'school/letters', 'harbour'],
  ...['money-input', 'select', 'combobox', 'multiselect', 'datepicker', 'table', 'scheduler'],
  ...['timeline', 'dialog', 'bottom-sheet', 'toast', 'fab', 'countdown', 'file-upload'],
  ...['markdown', 'rich-editor', 'dashboard', 'form', 'filter-builder'],
  ...[
    'services',
    'services/datetime',
    'services/pipes',
    'services/directives',
    'services/persian',
    'services/permissions',
    'tour',
    'services/persian-data',
  ],
];

for (const theme of ['light', 'dark'] as const) {
  for (const address of PAGES) {
    test(`/${address} has no serious problem, ${theme}`, async ({ page, open }) => {
      await open(`/${address}`, theme);
      // Not the grey boxes that are there until a dashboard has its layout.
      await expect(page.locator('bs-dashboard bs-skeleton')).toHaveCount(0);
      // On a wide screen the page scrolls in a box, and axe looks only at what can be seen of it.
      const height = await page.evaluate(() => {
        const inner = document.querySelector('.page')?.scrollHeight ?? 0;
        return Math.max(inner, document.documentElement.scrollHeight) + 200;
      });
      await page.setViewportSize({ width: page.viewportSize()!.width, height });
      // What still fades in has too little contrast. Spinners never end, and bars take seconds.
      await page.evaluate(() =>
        Promise.allSettled(
          document
            .getAnimations()
            .filter(({ effect }) => Number(effect?.getComputedTiming().endTime) < 1000)
            .map(({ finished }) => finished),
        ),
      );
      const { violations } = await new AxeBuilder({ page }).analyze();
      const found = violations
        .filter(({ impact }) => impact === 'critical' || impact === 'serious')
        .flatMap(({ id, nodes }) =>
          nodes
            .filter(
              ({ any }) =>
                !any.some(({ data }) =>
                  BOOTSTRAP_COLORS.includes(String([data?.fgColor, data?.bgColor])),
                ),
            )
            // A day can show two short texts, such as 24 and a price or a second date. Both are in its name, but
            // with the month between them. Axe wants them side by side.
            .filter(
              ({ html }) =>
                id !== 'label-content-name-mismatch' || !/data-(vc-date-btn|day)/.test(html),
            )
            .map((node) => `${id}: ${node.html.slice(0, 200)} ${node.failureSummary}`),
        );
      expect(found).toEqual([]);
    });
  }
}
