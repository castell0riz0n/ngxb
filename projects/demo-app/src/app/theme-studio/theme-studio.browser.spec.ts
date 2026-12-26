import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../../ngxb/testing/a11y';
import { appConfig } from '../app.config';
import { DemoSettings } from '../core/settings';

async function settle() {
  await TestBed.inject(ApplicationRef).whenStable();
  for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
}

async function open(dir: 'ltr' | 'rtl' = 'ltr') {
  await page.viewport(1280, 900);
  TestBed.configureTestingModule({ providers: appConfig.providers });
  TestBed.inject(DemoSettings).setDir(dir);
  const harness = await RouterTestingHarness.create('/theme-studio');
  await harness.fixture.whenStable();
  return harness.routeNativeElement!;
}

async function choose(studio: HTMLElement, name: string, value: string, event = 'input') {
  const control = studio.querySelector<HTMLInputElement>(`[name=${name}]`)!;
  control.value = value;
  control.dispatchEvent(new Event(event, { bubbles: true }));
  await settle();
}

describe('ThemeStudio', () => {
  afterEach(() => {
    localStorage.clear();
    TestBed.inject(DemoSettings).setDir('ltr');
  });

  it('shows a colour in the preview and in the CSS, keeps it, and resets', async () => {
    const studio = await open();
    const button = studio.querySelector<HTMLElement>('.canvas .theme-primary')!;
    const before = getComputedStyle(button).backgroundColor;
    await choose(studio, 'primary', '#aa00aa');
    await expect.poll(() => getComputedStyle(button).backgroundColor).toBe('rgb(170, 0, 170)');
    expect(studio.querySelector('.export')!.textContent).toContain('--bs-primary-bg: #aa00aa;');
    expect(localStorage.getItem('ngxb-theme-studio')).toContain('#aa00aa');
    // Outside the canvas nothing changes.
    expect(
      getComputedStyle(document.documentElement).getPropertyValue('--bs-primary-bg'),
    ).not.toContain('aa00aa');

    await userEvent.click(page.getByRole('button', { name: 'Reset to default' }));
    await settle();
    await expect.poll(() => getComputedStyle(button).backgroundColor).toBe(before);
    expect(studio.querySelector('.export')!.textContent).not.toContain('#aa00aa');
  });

  it('warns about a colour that text cannot have, and changes corners and scheme', async () => {
    const studio = await open();
    await choose(studio, 'primary', '#ffff00');
    expect(studio.querySelector('.warning')!.textContent).toContain('primary has');
    await expect
      .poll(() => getComputedStyle(studio.querySelector('.canvas .theme-primary')!).color)
      .toBe('rgb(0, 0, 0)');
    await choose(studio, 'radius', '0');
    await expect
      .poll(() => getComputedStyle(studio.querySelector('.canvas .card')!).borderRadius)
      .toBe('0px');
    const solid = studio.querySelector<HTMLElement>('.canvas .theme-success')!;
    await expect.poll(() => getComputedStyle(solid).borderRadius).toBe('0px');
    const height = solid.offsetHeight;
    await choose(studio, 'density', 'compact', 'change');
    await expect.poll(() => solid.offsetHeight).toBeLessThan(height);
    await choose(studio, 'scheme', 'dark', 'change');
    await expect
      .poll(() => getComputedStyle(studio.querySelector('.canvas')!).colorScheme)
      .toBe('dark');
  });

  it('starts with what was stored, without what is not a colour', async () => {
    localStorage.setItem(
      'ngxb-theme-studio',
      '{"colors":{"primary":"#aa00aa","danger":"red;}"},"radius":"x"}',
    );
    const studio = await open();
    const css = studio.querySelector('.export')!.textContent;
    expect(css).toContain('--bs-primary-bg: #aa00aa;');
    expect(css).toContain('--bs-danger-bg: #e62845;');
    expect(css).not.toContain('red');
  });

  it.each(['light', 'dark'] as const)('is accessible in slate indigo, %s', async (theme) => {
    const studio = await open();
    const settings = TestBed.inject(DemoSettings);
    settings.choose({ preset: 'slate-indigo' });
    settings.theme.set(theme);
    await settle();
    await expect
      .poll(() => getComputedStyle(studio.querySelector('.controls .theme-primary')!).borderColor)
      .not.toBe('');
    expect(getComputedStyle(document.documentElement).getPropertyValue('--bs-primary-bg')).toBe(
      '#4f46e5',
    );
    await expectAccessible();
    settings.choose({ preset: 'none' });
    settings.theme.set('auto');
    await settle();
  });

  it.each(['ltr', 'rtl'] as const)('fits and is accessible, %s, with the guide', async (dir) => {
    const studio = await open(dir);
    await settle();
    expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth);
    await expectAccessible();
    await userEvent.click(page.getByRole('button', { name: 'How to make a theme' }));
    await settle();
    expect(studio.querySelectorAll('.guide li').length).toBe(6);
    await expectAccessible();
  });
});
