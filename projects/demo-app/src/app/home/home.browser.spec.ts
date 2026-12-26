import { TestBed } from '@angular/core/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../../ngxb/testing/a11y';
import { appConfig } from '../app.config';
import { DemoSettings } from '../core/settings';

const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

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
    const before = home.querySelector('.stored code')!.textContent;
    await userEvent.click(sheet('Jalali'));
    await settle();
    expect(home.querySelector('.stored code')!.textContent).toBe(before);
    expect(home.querySelector('bs-datepicker')!.textContent).toMatch(/[۰-۹]/);
    expect(getComputedStyle(home.querySelector('bs-datepicker')!).direction).toBe('rtl');
    await expect.element(sheet('Jalali')).toHaveAttribute('aria-pressed', 'true');
    await expect.element(sheet('Gregorian')).toHaveAttribute('aria-pressed', 'false');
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
