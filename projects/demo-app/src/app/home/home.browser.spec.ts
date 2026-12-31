import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../../ngxb/testing/a11y';
import { appConfig } from '../app.config';
import { DemoSettings } from '../core/settings';
import { SECTIONS } from '../harbour/sections';

/** Until what was done is drawn, however busy the computer is. */
async function settle() {
  await TestBed.inject(ApplicationRef).whenStable();
  // Sizes are reported once more than the page is drawn.
  for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
}

async function open(width: number, dir: 'ltr' | 'rtl' = 'ltr') {
  await page.viewport(width, 900);
  TestBed.configureTestingModule({ providers: appConfig.providers });
  TestBed.inject(DemoSettings).setDir(dir);
  const harness = await RouterTestingHarness.create('/');
  await harness.fixture.whenStable();
  return harness.routeNativeElement!;
}

describe('Home', () => {
  afterEach(() => localStorage.clear());

  it('shows one day in four calendars, and lets people change both', async () => {
    const home = await open(1280);
    const sheet = (name: string) =>
      page.getByRole('button', { name: new RegExp(`${name} calendar$`) });
    await userEvent.click(sheet('Gregorian'));
    await userEvent.click(
      home.querySelector('bs-datepicker [role=gridcell] button, bs-datepicker td button')!,
    );
    await settle();
    const before = home.querySelector('.stored code')!.textContent;
    await userEvent.click(sheet('Jalali'));
    await settle();
    expect(home.querySelector('.stored code')!.textContent).toBe(before);
    expect(home.querySelector('bs-datepicker')!.textContent).toMatch(/[۰-۹]/);
    expect(getComputedStyle(home.querySelector('bs-datepicker')!).direction).toBe('rtl');
    await expect.element(sheet('Jalali')).toHaveAttribute('aria-pressed', 'true');
    await expect.element(sheet('Gregorian')).toHaveAttribute('aria-pressed', 'false');
  });

  it('leads to each page of the school', async () => {
    const home = await open(1280);
    const links = [...home.querySelectorAll('[aria-labelledby=school] dt a')];
    expect(links.map((link) => link.getAttribute('href'))).toEqual(
      ['', '/desk', '/students', '/timetable', '/calendar', '/enrol', '/letters', '/handbook'].map(
        (path) => `/school${path}`,
      ),
    );
  });

  it('leads to the services, from the top and with what each is for', async () => {
    const home = await open(1280);
    expect(home.querySelector('.actions a[href="/services"]')).not.toBeNull();
    const links = [...home.querySelectorAll('[aria-labelledby=services] dt a')];
    expect(links.map((link) => link.getAttribute('href'))).toEqual(
      ['', '/datetime', '/pipes', '/directives', '/permissions', '/persian', '/persian-data'].map(
        (path) => `/services${path}`,
      ),
    );
  });

  it('leads from the top to the table of the harbour', async () => {
    const home = await open(1280);
    const link = [...home.querySelectorAll('.actions a')].map((it) => it.getAttribute('href'));
    expect(link).toContain('/harbour/manifest');
  });

  it('leads to each page of the harbour', async () => {
    const home = await open(1280);
    const links = [...home.querySelectorAll('[aria-labelledby=harbour] dt a')];
    expect(links.map((link) => link.getAttribute('href'))).toEqual(
      SECTIONS.map(({ id }) => `/${id}`),
    );
  });

  it.each([
    [360, 'ltr', 'light'],
    [1280, 'rtl', 'dark'],
  ] as const)('fits a window of %s pixels, %s, %s', async (width, dir, theme) => {
    const home = await open(width, dir);
    const settings = TestBed.inject(DemoSettings);
    settings.theme.set(theme);
    await settle();
    expect(home.scrollWidth).toBeLessThanOrEqual(document.documentElement.clientWidth);
    expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth);
    await expectAccessible();
    settings.theme.set('auto');
    settings.setDir('ltr');
    await settle();
  });
});
