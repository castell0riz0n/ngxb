import { boxOf, expect, expectInWindow, test } from './demo';

const isMobile = () => test.info().project.name === 'mobile';

test('chips of a multiselect never lie under its arrow', async ({ page, open }) => {
  await open('/multiselect');
  const fields = page.locator('app-lines-example bs-multiselect');
  await expect(fields).toHaveCount(6);
  const counts: number[] = [];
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
    counts.push(chips.length);
    // The arrow is at the end, and everything else before it.
    if (isRtl) expect(caret.left - edge.left).toBeLessThan(edge.width / 4);
    else expect(edge.right - caret.right).toBeLessThan(edge.width / 4);
    for (const { left, right } of chips) {
      if (isRtl) expect(left).toBeGreaterThanOrEqual(caret.right);
      else expect(right).toBeLessThanOrEqual(caret.left);
    }
  }
  expect(counts).toEqual([0, 1, 12, 0, 1, 12]);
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
    ['Gregorian', 'ltr', 'December 2026'],
    ['Jalali', 'rtl', 'آذر ۱۴۰۵'],
    ['Hijri', 'rtl', 'رجب 1448'],
    ['Hebrew', 'rtl', 'טבת 5787'],
  ] as const) {
    await scheduler.getByRole('button', { name, exact: true }).click();
    await expect(scheduler).toHaveAttribute('dir', dir);
    await expect(scheduler.locator('.title')).toHaveText(title);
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

test('a context menu turns round at the edges of the window', async ({ page, open }) => {
  test.skip(isMobile(), 'A phone has no right click.');
  await open('/context-menu');
  // Wide enough for a menu in place of a sheet, and without the list of pages at the side.
  await page.setViewportSize({ width: 900, height: 700 });
  const file = page.locator('app-basic-example li').last();
  const openAt = async (end: 'left' | 'right', block: ScrollLogicalPosition) => {
    await file.evaluate(async (element, to) => {
      element.scrollIntoView({ block: to });
      // The browser tells of it in the next frame, and scrolling closes a menu.
      for (let i = 0; i < 2; i++) await new Promise(requestAnimationFrame);
    }, block);
    const { x, y, width, height } = (await file.boundingBox())!;
    const point = { x: end === 'left' ? x + 2 : x + width - 2, y: y + height / 2 };
    await page.mouse.click(point.x, point.y, { button: 'right' });
    await expectInWindow(page, '.menu:popover-open');
    const box = await boxOf(page, '.menu:popover-open');
    await page.keyboard.press('Escape');
    await expect(page.locator('.menu:popover-open')).toHaveCount(0);
    return { box, point };
  };
  const left = await openAt('left', 'center');
  expect(left.box.left).toBeGreaterThanOrEqual(left.point.x - 1);
  const right = await openAt('right', 'center');
  expect(right.box.right).toBeLessThanOrEqual(right.point.x + 1);
  // Too low for the menu to fit below.
  await page.setViewportSize({ width: 900, height: 480 });
  const low = await openAt('left', 'end');
  expect(low.point.y + low.box.bottom - low.box.top).toBeGreaterThan(480);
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
  await expect(time).toContainText(/4:5[0-8]/);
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

test('a dashboard is kept when the page loads again', async ({ page, open }) => {
  test.skip(isMobile(), 'A phone has buttons instead of handles.');
  await open('/school/desk');
  const widget = 'bs-dashboard-widget[aria-label=Fees]';
  const before = await boxOf(page, widget);
  const { left } = await boxOf(page, 'bs-dashboard');
  await page.getByRole('button', { name: 'Customize' }).click();
  const handle = await boxOf(page, '[aria-label="Move Fees"]');
  const [x, y] = [handle.left + 8, handle.top + 8];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - 60, y + 5);
  await page.mouse.move(x - (before.left - left), y + 5);
  await page.mouse.up();
  await expect(page.locator('bs-dashboard')).toContainText('Saved');
  await page.getByRole('button', { name: 'Done' }).click();

  await page.reload();
  await expect.poll(async () => (await boxOf(page, widget)).left).toBeCloseTo(left, 0);
  await expect(page.locator('[aria-label="Move Fees"]')).toHaveCount(0);
});

test('a chart does not make its widget taller on a phone', async ({ page, open }) => {
  test.skip(!isMobile(), 'Only where widgets stand in one column.');
  for (const address of ['/dashboard', '/school/desk']) {
    await open(address);
    await expect(page.locator('bs-dashboard-widget bs-sparkline').first()).toBeVisible();
    const { top, bottom } = await boxOf(page, 'bs-dashboard-widget:has(bs-sparkline)');
    expect(bottom - top, address).toBeLessThan(260);
  }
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
