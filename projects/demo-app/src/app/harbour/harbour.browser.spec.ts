import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../../ngxb/testing/a11y';
import { appConfig } from '../app.config';
import { DemoSettings } from '../core/settings';
import { SECTIONS } from './sections';
import { Harbour } from './store';

async function settle() {
  await TestBed.inject(ApplicationRef).whenStable();
  for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame);
}
const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)];
const root = document.documentElement;
const button = (name: string | RegExp) =>
  page.getByRole('button', { name, exact: typeof name === 'string' }).first();
const press = (name: string | RegExp) => userEvent.click(button(name));

async function open(id: string, width = 1280) {
  await page.viewport(width, 900);
  TestBed.configureTestingModule({ providers: appConfig.providers });
  const harness = await RouterTestingHarness.create('/' + id);
  await harness.fixture.whenStable();
  await settle();
  return TestBed.inject(Harbour);
}

describe('The harbour', () => {
  afterEach(() => localStorage.clear());

  describe.each(SECTIONS.map(({ id, title }) => [title, id]))('%s', (title, id) => {
    it.each([
      [360, 'ltr', 'light'],
      [360, 'rtl', 'dark'],
      [1280, 'rtl', 'light'],
      [1280, 'ltr', 'dark'],
    ] as const)('fits %s pixels, %s, %s, and is accessible', async (width, dir, theme) => {
      await open(id, width);
      const settings = TestBed.inject(DemoSettings);
      settings.setDir(dir);
      settings.theme.set(theme);
      await settle();
      expect(all('h1').map((one) => one.textContent)).toEqual([title]);
      await expect.poll(() => root.scrollWidth).toBe(root.clientWidth);
      await expectAccessible();
      settings.setDir('ltr');
      settings.theme.set('auto');
      await settle();
    });

    it('opens every part of the list below it', async () => {
      await open(id);
      const names = all('.parts button').map((one) => one.textContent!.trim());
      expect(names).toHaveLength(SECTIONS.find((one) => one.id === id)!.parts.length);
      for (const name of names) {
        await userEvent.click(
          page.getByRole('region', { name: 'Parts on this page' }).getByText(name),
        );
        const drawer = page.getByRole('dialog', { name });
        await expect.element(drawer.getByText('As it is on this page')).toBeVisible();
        expect(drawer.element().querySelector('code')!.textContent).toMatch(/^import/);
        await userEvent.click(drawer.getByRole('button', { name: 'Close' }));
        await expect.poll(() => all('dialog[open]')).toHaveLength(0);
      }
    });
  });

  it('has its own look, and gives back the one from before', async () => {
    await open('harbour');
    expect(root.dataset).toMatchObject({ ngxbTheme: 'signal', ngxbFocus: 'fill' });
    await TestBed.inject(Router).navigateByUrl('/school');
    await settle();
    expect(root.dataset).not.toHaveProperty('ngxbTheme');
    expect(root.dataset).not.toHaveProperty('ngxbFocus');
  });

  it('leaves the look alone when someone has chosen one', async () => {
    localStorage.setItem('ngxb-demo', JSON.stringify({ look: { preset: 'slate-indigo' } }));
    await open('harbour');
    expect(root.dataset).toMatchObject({ ngxbTheme: 'slate-indigo', ngxbFocus: 'fill' });
  });

  it('shows a part instead of using it while it is inspected', async () => {
    const harbour = await open('harbour');
    await press('Inspect');
    await userEvent.click(button('Clear Aurora Bay to leave'));
    await expect.element(page.getByRole('dialog', { name: 'Button' })).toBeVisible();
    expect(harbour.ships()[0].cleared).toBe(false);
    await userEvent.click(page.getByRole('dialog').getByRole('button', { name: 'Close' }));
    await expect.poll(() => all('dialog[open]')).toHaveLength(0);
    await press('Inspect');
    await userEvent.click(button('Clear Aurora Bay to leave'));
    await expect.poll(() => harbour.ships()[0].cleared).toBe(true);
    await expect.element(page.getByText(/^Aurora Bay may leave/)).toBeVisible();
  });

  it('lets the water fall with the time', async () => {
    await open('harbour');
    const hull = all('.ship')[0];
    const before = hull.getBoundingClientRect().bottom;
    const slider = page.getByRole('slider', { name: 'Time' });
    await userEvent.fill(slider, '360');
    await settle();
    await expect.element(slider).toHaveAttribute('aria-valuetext', '06:00');
    await expect.element(button(/^Aurora Bay/)).toHaveTextContent('Aurora Bay aground');
    await expect.poll(() => hull.getBoundingClientRect().bottom).toBeGreaterThan(before + 5);
    await press('Now');
    await expect.element(slider).toHaveValue('580');
  });

  it('writes down its look for other apps', async () => {
    const harbour = await open('harbour');
    expect(harbour.code()).toContain('<html data-ngxb-theme="signal" data-ngxb-focus="fill">');
    expect(harbour.code()).toContain("@import '@whiteink/ngxb/themes/theme-signal.css';");
    expect(harbour.code()).not.toContain('provideBsConfig');
    harbour.appearance.set('elevated');
    await settle();
    expect(harbour.code()).toContain("provideBsConfig({ appearance: 'elevated' })");
    // It reaches all parts of the pages.
    expect(all('bs-countdown[data-ngxb-appearance=elevated]')).toHaveLength(1);
  });

  it('releases what is held', async () => {
    const harbour = await open('harbour/manifest');
    const held = () => harbour.cargo().filter(({ state }) => state === 'Held').length;
    const before = held();
    const row = all('tbody tr').find((one) => one.textContent!.includes('KQ-4112'))!;
    await userEvent.click(row.querySelector('input')!);
    await press('Release 1');
    await expect.poll(held).toBe(before - 1);
    await expect.element(page.getByText(/^Released KQ-4112/)).toBeVisible();
  });
});
