import { Component, signal } from '@angular/core';
import { page as browser } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { freezeToday } from '../../../testing/datepicker';
import { el, Page } from '../../../testing/dom';
import { BsInputDatepicker } from './input-datepicker';

@Component({
  imports: [BsInputDatepicker],
  template: `
    <h1>Text</h1>
    <label for="date">Date</label>
    <input
      id="date"
      class="form-control"
      bsDatepicker
      locale="en"
      [dir]="dir()"
      [sheetOnMobile]="sheetOnMobile()"
      [toggleElement]="toggle"
      [(value)]="value"
    />
    <button #toggle id="toggle" type="button" class="btn-outline">Choose</button>
  `,
})
class Host {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly sheetOnMobile = signal(true);
  readonly value = signal<unknown>(null);
}

const field = () => el<HTMLInputElement>('#date');
const popup = () => el('[data-vc="calendar"]:not([data-vc-calendar-closing])');

describe('a datepicker as a sheet', () => {
  freezeToday();
  beforeEach(() => browser.viewport(390, 700));
  afterEach(() => document.documentElement.removeAttribute('data-bs-theme'));

  it('takes the place of the keyboard, with focus on a day', async () => {
    const page = await Page.open(Host);
    expect(field().inputMode).toBe('none');
    await page.click('#date');
    await vi.waitFor(() =>
      expect(popup().getBoundingClientRect().bottom).toBeCloseTo(window.innerHeight, 0),
    );
    expect(popup().classList).toContain('bs-sheet');
    expect(popup().getBoundingClientRect().width).toBe(document.documentElement.clientWidth);
    // In the middle.
    const { left, right } = popup().querySelector('[role=grid]')!.getBoundingClientRect();
    expect(left).toBeCloseTo(document.documentElement.clientWidth - right, 0);
    expect(popup().contains(document.activeElement)).toBe(true);
    await page.press('{ArrowRight}');
    await page.press('{Enter}');
    expect(page.host.value()).not.toBeNull();
    expect(popup()).toBeNull();
    expect(document.activeElement).toBe(field());
  });

  it('gives focus back after a press outside, which does nothing else', async () => {
    const page = await Page.open(Host);
    await page.click('#toggle');
    expect(popup()).not.toBeNull();
    const { left, top } = field().getBoundingClientRect();
    await page.clickAt(left + 5, top + 5);
    expect(popup()).toBeNull();
    expect(document.activeElement).toBe(el('#toggle'));
    await page.click('#date');
    expect(popup()).not.toBeNull();
    await page.press('{Escape}');
    expect(popup()).toBeNull();
    expect(document.activeElement).toBe(field());
  });

  it('is beside the input when it is no sheet', async () => {
    const page = await Page.open(Host, (host) => host.sheetOnMobile.set(false));
    expect(field().hasAttribute('inputmode')).toBe(false);
    await page.click('#date');
    expect(popup().classList).not.toContain('bs-sheet');
    expect(document.activeElement).toBe(field());
  });

  it.each(['light', 'dark'])('has no problems that axe can find, %s', async (theme) => {
    document.documentElement.dataset['bsTheme'] = theme;
    const page = await Page.open(Host);
    await page.click('#date');
    expect(popup().classList).toContain('bs-sheet');
    await expectAccessible();
  });
});
