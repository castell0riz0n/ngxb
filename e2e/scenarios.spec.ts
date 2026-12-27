import { boxOf, expect, expectInWindow, test } from './demo';

const isMobile = () => test.info().project.name === 'mobile';

test('chips of a multiselect never lie under its arrow', async ({ page, open }) => {
  await open('/multiselect');
  const fields = page.locator('app-lines-example bs-multiselect');
  await expect(fields).toHaveCount(6);
  for (const field of await fields.all()) {
    const { chips, caret, isRtl, edge } = await field.evaluate((element) => {
      const box = (part: Element) => part.getBoundingClientRect().toJSON() as DOMRect;
      return {
        chips: [...element.querySelectorAll('.chip')].map(box),
        caret: box(element.querySelector('.combobox-caret')!),
        isRtl: getComputedStyle(element).direction === 'rtl',
        edge: box(element),
      };
    });
    // The arrow is at the end, and everything else before it.
    if (isRtl) expect(caret.left - edge.left).toBeLessThan(edge.width / 4);
    else expect(edge.right - caret.right).toBeLessThan(edge.width / 4);
    for (const { left, right } of chips) {
      if (isRtl) expect(left).toBeGreaterThanOrEqual(caret.right);
      else expect(right).toBeLessThanOrEqual(caret.left);
    }
  }
});

test('the list of pages and the page scroll by themselves', async ({ page, open }) => {
  test.skip(isMobile(), 'A phone has the list in a drawer.');
  await open('/datepicker');
  const list = page.locator('nav[aria-label=Components]');
  const content = page.locator('.page');
  await list.evaluate((element) => (element.scrollTop = 120));
  await content.hover();
  await page.mouse.wheel(0, 500);
  await expect.poll(() => content.evaluate(({ scrollTop }) => scrollTop)).toBeGreaterThan(300);
  expect(await list.evaluate(({ scrollTop }) => scrollTop)).toBe(120);

  await list.getByRole('link', { name: 'Accordion' }).click();
  await expect(page.locator('h1')).toHaveText('Accordion');
  expect(await content.evaluate(({ scrollTop }) => scrollTop)).toBe(0);
});

test('a phone has the pages in a drawer, and lists in a sheet', async ({ page, open }) => {
  test.skip(!isMobile(), 'Only on a phone.');
  await open('/css-only');
  await page.getByRole('button', { name: 'All pages' }).tap();
  await expectInWindow(page, 'nav dialog[open]');
  await page.locator('nav dialog').getByRole('link', { name: 'Select', exact: true }).tap();
  await expect(page.locator('h1')).toHaveText('Select');
  await expect(page.locator('nav dialog')).toBeHidden();

  await page.locator('#class').tap();
  const sheet = page.locator('.menu:popover-open, dialog[open]').first();
  await expect(sheet).toBeVisible();
  const { left, right, bottom } = await boxOf(page, '.menu:popover-open, dialog[open]');
  expect([left, right, Math.round(bottom)]).toEqual([0, 390, 844]);
  await sheet.getByRole('option', { name: 'Business' }).tap();
  await expect(page.getByText('Value: Business')).toBeVisible();
});

test('a scheduler and a datepicker in four calendars', async ({ page, open }) => {
  await open('/scheduler');
  const scheduler = page.locator('app-calendars-example bs-scheduler');
  for (const [name, dir, title] of [
    ['Gregorian', 'ltr', /December 2026/],
    ['Jalali', 'rtl', /دی ۱۴۰۵/],
    ['Hijri', 'rtl', /رجب/],
    ['Hebrew', 'rtl', /טבת/],
  ] as const) {
    await scheduler.getByRole('button', { name, exact: true }).click();
    await expect(scheduler).toHaveAttribute('dir', dir);
    await expect(scheduler).toContainText(title);
  }

  await open('/datepicker');
  const example = page.locator('app-four-calendars-example');
  // 1 Dey 1405. All four show the same day.
  await example
    .getByLabel('Jalali')
    .getByRole('gridcell')
    .filter({ hasText: /^\s*۱\s*$/ })
    .first()
    .click();
  await expect(example.locator('code')).toHaveText('"2026-12-22"');
  await expect(example.getByLabel('Gregorian').locator('[aria-selected=true]')).toHaveText('22');
});

test('an event of the scheduler tells of a click', async ({ page, open }) => {
  await open('/scheduler');
  const example = page.locator('app-basic-example');
  await example.getByText('Book fair').first().click();
  await expect(example.getByRole('status').last()).toHaveText('Book fair was clicked.');
});

test('a timeline across and down, in each scale', async ({ page, open, dir }) => {
  await open('/timeline');
  const example = page.locator('app-scales-example');
  for (const scale of ['month-grid', '2h', '6h']) {
    await example.getByRole('button', { name: scale, exact: true }).click();
    await expect(example.getByText('Workshop').first()).toBeAttached();
  }
  // Later is further along, in the direction of the page.
  const [workshop, fair] = await Promise.all(
    ['Workshop', 'Fair'].map((name) => example.getByText(name).first().boundingBox()),
  );
  expect(Math.sign(fair!.x - workshop!.x)).toBe(dir === 'ltr' ? 1 : -1);

  const down = page.locator('app-vertical-example');
  const [surgery, visits] = await Promise.all(
    ['Surgery', 'Visits'].map((name) => down.getByText(name).first().boundingBox()),
  );
  expect(visits!.y).toBeGreaterThan(surgery!.y);
});

test('a context menu stays in the window', async ({ page, open }) => {
  test.skip(isMobile(), 'A phone has no right click.');
  await open('/context-menu');
  const file = page.locator('app-basic-example li').last();
  for (const height of [800, 420]) {
    await page.setViewportSize({ width: 700, height });
    await file.scrollIntoViewIfNeeded();
    const { width, height: tall } = (await file.boundingBox())!;
    for (const x of [2, width - 2]) {
      await file.click({ button: 'right', position: { x, y: tall / 2 } });
      await expectInWindow(page, '.menu:popover-open');
      await page.keyboard.press('Escape');
      await expect(page.locator('.menu:popover-open')).toHaveCount(0);
    }
  }
});

test('an upload shows how far it is in the middle of a ring', async ({ page, open }) => {
  await open('/file-upload');
  const example = page.locator('app-file-upload-sending-example');
  await example.locator('input[type=file]').setInputFiles({
    name: 'ticket.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.alloc(2000),
  });
  const ring = example.locator('bs-circular-progress').last();
  await expect(ring).toContainText(/\d+/);
  const { off, numbers } = await ring.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element.querySelector('.middle')!);
    const [text, whole] = [range.getBoundingClientRect(), element.getBoundingClientRect()];
    return {
      off: [
        text.left + text.width / 2 - whole.left - whole.width / 2,
        text.top + text.height / 2 - whole.top - whole.height / 2,
      ],
      numbers: getComputedStyle(element.querySelector('.middle')!).fontVariantNumeric,
    };
  });
  for (const distance of off) expect(Math.abs(distance)).toBeLessThan(2);
  expect(numbers).toContain('tabular-nums');
});

test('a countdown is kept when the page loads again', async ({ page, open }) => {
  await open('/countdown');
  const example = page.locator('app-basic-example');
  const time = example.locator('bs-countdown');
  const button = (name: string) => example.getByRole('button', { name, exact: true });
  await button('Start').click();
  await expect(time).toContainText('4:58');
  await button('Pause').click();
  const paused = await time.innerText();

  await page.reload();
  await expect(example).toContainText('It is paused.');
  await expect(time).toHaveText(paused, { useInnerText: true });
  await button('Resume').click();
  await expect(example).toContainText('It is running.');

  await page.reload();
  await expect(example).toContainText('It is running.');
  await expect(time).not.toHaveText(paused, { useInnerText: true });
});

test('the actions of a floating button stay in the window', async ({ page, open }) => {
  await open('/fab');
  const example = page.locator('app-menu-example');
  await example.getByRole('button', { name: 'Add something' }).click();
  // On a phone, they are in a sheet.
  const photo = page
    .getByRole('button', { name: 'Photo' })
    .or(page.getByRole('menuitem', { name: 'Photo' }));
  await expect(photo.first()).toBeInViewport({ ratio: 1 });
  await photo.first().click();
  await expect(example.getByRole('status').first()).toHaveText('A photo');
});

test('a busy button takes no second click', async ({ page, open }) => {
  await open('/button');
  const example = page.locator('app-action-example');
  const save = example.getByRole('button', { name: 'Save' });
  await save.click();
  await expect(save).toHaveAttribute('aria-busy', 'true');
  await page.waitForTimeout(700);
  await save.click({ force: true });
  // 1.5 seconds after the first click. A second one would have begun again.
  await expect(example).toContainText('Saved as trip 2041', { timeout: 1200 });
  await expect(save).not.toHaveAttribute('aria-busy', 'true');
});
