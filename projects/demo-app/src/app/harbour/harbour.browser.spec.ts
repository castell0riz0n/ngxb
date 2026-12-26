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

  it('goes to a ship, and inspects, from its palette', async () => {
    const harbour = await open('harbour');
    await press(/^Go to/);
    await userEvent.keyboard('marit{Enter}');
    await expect.poll(() => TestBed.inject(Router).url).toBe('/harbour/berths');
    expect(harbour.call()).toBe('marit');
    await press(/^Go to/);
    await userEvent.keyboard('inspect{Enter}');
    await expect.element(button('Inspect')).toHaveAttribute('aria-pressed', 'true');
  });

  it('changes the order of the pilot, and takes it back', async () => {
    const harbour = await open('harbour');
    const ships = () => harbour.queue().map(({ ship }) => ship);
    const first = ships();
    await press('Move Corvus');
    await userEvent.keyboard('{Home}{Enter}');
    expect(ships()).toEqual(['Corvus', 'Marit', 'Osprey', 'Lady Vesna']);
    await expect.element(page.getByText('Corvus is next.')).toBeVisible();
    await press('Undo');
    await expect.poll(ships).toEqual(first);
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

  it('takes a new weight, and not one that is too much for the crane', async () => {
    const harbour = await open('harbour/manifest');
    const { number, weight } = harbour.cargo()[0];
    const cell = () => all('tr[data-row]')[0].querySelector<HTMLButtonElement>('.edit.edit')!;
    const write = async (text: string) => {
      await userEvent.click(cell());
      await userEvent.fill(all('bs-grid-editor input')[0], text);
      await userEvent.keyboard('{Enter}');
      await expect.poll(() => cell().textContent!.trim()).toBe(text);
    };
    await write('900');
    await expect.element(page.getByText(/The crane lifts 500 tonnes at most/)).toBeVisible();
    await expect.poll(() => cell().textContent!.trim()).toBe(`${weight}`);
    await write('120');
    await expect.poll(() => harbour.cargo()[0]).toMatchObject({ number, weight: 120 });
  });

  it('puts the cargo into groups, each with its weight', async () => {
    const harbour = await open('harbour/manifest');
    await userEvent.click(page.getByRole('combobox', { name: 'Group by' }));
    await userEvent.click(page.getByRole('option', { name: 'By ship' }));
    await expect.element(page.getByRole('button', { name: /^Ship: Aurora Bay/ })).toBeVisible();
    expect(harbour.view()!.groupBy).toBe('ship');
  });

  it('changes the same call in the plan and in the fields', async () => {
    const harbour = await open('harbour/berths');
    const vesna = () => harbour.calls().find(({ id }) => id === 'vesna')!;
    await expect.element(page.getByText(/Osprey and Lady Vesna are at one berth/)).toBeVisible();
    const time = page.getByRole('textbox', { name: 'At' });
    await expect.element(time).toHaveValue('12:00');
    await userEvent.fill(time, '1830');
    await expect.poll(() => vesna().start).toEqual(new Date(2026, 11, 19, 18, 30));
    // It still stays for a day.
    expect(vesna().end).toEqual(new Date(2026, 11, 20, 18, 30));
    await expect.element(page.getByText(/Every ship has a berth for itself/)).toBeVisible();

    await press('Six hours later');
    await expect.poll(() => vesna().start).toEqual(new Date(2026, 11, 20, 0, 30));
    await press('Undo');
    await expect.poll(() => vesna().start).toEqual(new Date(2026, 11, 19, 18, 30));
  });

  it('cancels a call and makes a new one in the menus of the plan', async () => {
    const harbour = await open('harbour/berths');
    const ships = () => harbour.calls().map(({ ship }) => ship);
    await userEvent.click(page.getByRole('button', { name: /^Marit/ }), { button: 'right' });
    await userEvent.click(page.getByRole('menuitem', { name: 'Cancel the call' }));
    expect(ships()).not.toContain('Marit');
    expect(harbour.queue().map(({ ship }) => ship)).not.toContain('Marit');
    await press('Undo');
    await expect.poll(ships).toContain('Marit');

    const track = all('.lane .track').at(-1)!;
    const { left, top } = track.getBoundingClientRect();
    track.dispatchEvent(
      new MouseEvent('contextmenu', {
        bubbles: true,
        cancelable: true,
        clientX: left + 5,
        clientY: top + 5,
      }),
    );
    await userEvent.click(page.getByRole('menuitem', { name: 'New call here' }));
    expect(harbour.calls().at(-1)).toMatchObject({ ship: 'New ship 1', berth: 'At anchor' });
    await expect.element(page.getByRole('heading', { name: 'New ship 1' })).toBeVisible();
  });

  it('takes a ship that declares its arrival into the plan', async () => {
    const harbour = await open('harbour/declare');
    const field = (name: string) => page.getByRole('textbox', { name });
    await userEvent.fill(field('IMO number'), '9176188');
    await press('Next');
    await expect.element(page.getByText('This is no IMO number. Check the digits.')).toBeVisible();
    await userEvent.fill(field('IMO number'), '9176187');
    await userEvent.fill(field('Name'), 'Tern');
    await userEvent.click(page.getByRole('combobox', { name: 'Flag' }));
    await userEvent.click(page.getByRole('option', { name: 'Norway' }));
    await press('Next');
    await userEvent.fill(field('Arrives on'), '2026/12/19');
    await userEvent.keyboard('{Escape}');
    await userEvent.fill(field('Pilot at'), '23:00');
    await press('Next');
    await expect.element(page.getByText('We cannot take this.')).toBeVisible();
    await userEvent.fill(field('Pilot at'), '7');
    await press('Next');
    await userEvent.fill(field('Code of the captain'), '123456');
    await press('Declare');
    await expect.element(page.getByRole('heading', { name: 'Berth plan' })).toBeVisible();
    expect(harbour.calls().at(-1)).toMatchObject({
      ship: 'Tern',
      berth: 'At anchor',
      start: new Date(2026, 11, 19, 7),
    });
    await expect.element(page.getByRole('heading', { name: 'Tern' })).toBeVisible();
  });

  it('lets people try the variables of a part, on the page', async () => {
    await open('harbour/berths');
    const timeline = all('bs-timeline')[0];
    const size = () => timeline.style.getPropertyValue('--ngxb-timeline-slot-size');
    await userEvent.click(
      page.getByRole('region', { name: 'Parts on this page' }).getByText('Timeline'),
    );
    await userEvent.fill(page.getByRole('slider', { name: 'Hours' }), '5');
    await expect.poll(size).toBe('5rem');
    const drawer = page.getByRole('dialog', { name: 'Timeline' });
    expect(drawer.element().querySelector('code')!.textContent).toBe(
      'bs-timeline {\n  --ngxb-timeline-slot-size: 5rem;\n}',
    );
    await userEvent.click(drawer.getByRole('button', { name: 'Reset' }));
    await expect.poll(size).toBe('');

    await userEvent.fill(page.getByRole('slider', { name: 'Hours' }), '4');
    await expect.poll(size).toBe('4rem');
    await userEvent.click(drawer.getByRole('button', { name: 'Close' }));
    await expect.poll(size).toBe('');
  });
});
