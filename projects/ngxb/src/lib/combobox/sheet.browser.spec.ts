import { Component, signal } from '@angular/core';
import { page as browser } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsCombobox } from './public-api';

@Component({
  imports: [BsCombobox],
  template: `
    <h1>Text</h1>
    <form (submit)="$event.preventDefault(); submits.push(1)">
      <label for="plain">Plain</label>
      <bs-combobox inputId="plain" sheetOnMobile [options]="cities" [(value)]="plain" />
      <label for="many">Many</label>
      <bs-combobox inputId="many" sheetOnMobile multiple [options]="cities" [(value)]="many" />
      <label for="long">Long</label>
      <bs-combobox inputId="long" sheetOnMobile multiple [options]="numbers" />
      <label for="text">Text</label>
      <bs-autocomplete inputId="text" sheetOnMobile [options]="cities" [(value)]="text" />
      <label for="tags">Tags</label>
      <bs-tags-input inputId="tags" sheetOnMobile [(value)]="tags" />
      <label for="custom">Custom</label>
      <bs-combobox
        inputId="custom"
        sheetOnMobile
        allowCustom
        [options]="cities"
        [(value)]="custom"
      />
      <button id="submit" class="btn-outline">Send</button>
    </form>
  `,
})
class Host {
  readonly cities = ['Tehran', 'Berlin', 'Shiraz'];
  readonly numbers = Array.from({ length: 60 }, (_, index) => `${index}`);
  readonly plain = signal<string | null>(null);
  readonly many = signal<string[]>(['Berlin']);
  readonly text = signal('Rome');
  readonly tags = signal<string[]>([]);
  readonly custom = signal<string | null>(null);
  readonly submits: number[] = [];
}

const control = (id: string) => el(`#${id}`);
const sheet = () => document.querySelector<HTMLElement>('.menu.show');
const field = () => el<HTMLInputElement>('.menu.show .combobox-search-input');
const options = () =>
  [...sheet()!.querySelectorAll('[role=option]')].map((option) => option.textContent!.trim());

async function open(id: string): Promise<Page<Host>> {
  const page = await Page.open(Host);
  await page.click(`#${id}`);
  await vi.waitFor(() =>
    expect(sheet()!.getBoundingClientRect().bottom).toBeCloseTo(window.innerHeight, 0),
  );
  expect(sheet()!.classList).toContain('bs-sheet');
  expect(sheet()!.getBoundingClientRect().width).toBe(document.documentElement.clientWidth);
  return page;
}

describe('a combobox as a sheet', () => {
  beforeEach(() => browser.viewport(390, 700));
  afterEach(() => document.documentElement.removeAttribute('data-bs-theme'));

  it('keeps focus on a button without a search', async () => {
    const page = await open('plain');
    expect(document.activeElement).toBe(control('plain'));
    await page.press('{ArrowDown}');
    await page.press('{Enter}');
    expect(page.host.plain()).toBe('Tehran');
    expect(sheet()).toBeNull();
  });

  it('has rows for a finger, with the check beside the text', async () => {
    const page = await open('plain');
    page.host.plain.set('Berlin');
    await page.settle();
    const row = el('.menu.show .selected');
    expect(row.offsetHeight).toBeGreaterThanOrEqual(44);
    const middle = (selector: string) => {
      const { top, bottom } = row.querySelector(selector)!.getBoundingClientRect();
      return (top + bottom) / 2;
    };
    expect(Math.abs(middle('.menu-item-check') - middle('span'))).toBeLessThan(1.5);
  });

  it('puts the search into the sheet, and gives focus back', async () => {
    const page = await open('many');
    expect(control('many').localName).toBe('button');
    expect(document.activeElement).toBe(field());
    await page.press('sh');
    expect(options()).toEqual(['Shiraz']);
    await page.press('{ArrowDown}');
    await page.press('{Enter}');
    expect(page.host.many()).toEqual(['Berlin', 'Shiraz']);
    await page.press('{Enter}');
    expect(page.host.submits).toEqual([]);
    const { left, top } = el('h1').getBoundingClientRect();
    await page.clickAt(left + 5, top + 5);
    expect(sheet()).toBeNull();
    expect(document.activeElement).toBe(control('many'));
  });

  it('keeps the search in view while a long list scrolls', async () => {
    const page = await open('long');
    sheet()!.scrollTop = 600;
    await page.settle();
    expect(sheet()!.scrollTop).toBe(600);
    const { left, top, width, height } = field().getBoundingClientRect();
    const seen = [1, height - 1].map((y) => document.elementFromPoint(left + width / 2, top + y));
    expect(seen).toEqual([field(), field()]);
    expect(top).toBeGreaterThanOrEqual(
      el('.menu.show .bs-sheet-handle').getBoundingClientRect().bottom,
    );
  });

  it('shows a free text in the sheet, to go on with it', async () => {
    const page = await open('text');
    expect(field().value).toBe('Rome');
    await page.press('{End} 2');
    expect(page.host.text()).toBe('Rome 2');
    expect(sheet()!.textContent).not.toContain('No results');
    await page.press('{Enter}');
    expect(sheet()).toBeNull();
    expect(control('text').textContent!.trim()).toBe('Rome 2');
    expect(page.host.text()).toBe('Rome 2');
    // Also without a change.
    await page.click('#text');
    await page.press('{Enter}');
    expect(sheet()).toBeNull();
    expect(page.host.submits).toEqual([]);
  });

  it('takes tags', async () => {
    const page = await open('tags');
    await page.press('a{Enter}');
    await page.press('b{Enter}');
    expect(page.host.tags()).toEqual(['a', 'b']);
    expect(document.activeElement).toBe(field());
  });

  it('keeps a text of your own after a press outside, but not after Escape', async () => {
    const page = await open('custom');
    await page.press('Rome');
    await page.press('{Escape}');
    expect(page.host.custom()).toBeNull();
    await page.click('#custom');
    await page.press('Rome');
    await page.clickAt(5, 5);
    expect(page.host.custom()).toBe('Rome');
    expect(sheet()).toBeNull();
  });

  it('has its contents when it opens again just as it has faded out', async () => {
    const page = await open('custom');
    await page.press('{Escape}');
    const menu = document.querySelector('.menu.bs-sheet')!;
    const fades = menu.getAnimations();
    expect(fades).not.toHaveLength(0);
    // Asked for before the end, and drawn after it.
    fades.forEach((fade) => fade.finish());
    control('custom').click();
    await page.settle();
    await vi.waitFor(() => expect(sheet()).not.toBeNull());
    expect(document.activeElement).toBe(field());
    expect(options()).toHaveLength(3);
  });

  it('stays what it is while the window changes', async () => {
    const page = await open('many');
    await browser.viewport(1000, 700);
    await page.settle();
    expect(sheet()!.classList).toContain('bs-sheet');
    expect(document.activeElement).toBe(field());
    await page.press('{Escape}');
    // Some browsers report the new width a little later.
    await vi.waitFor(() => expect(control('many').localName).toBe('input'));
    await page.click('#many');
    expect(sheet()!.classList).not.toContain('bs-sheet');
  });

  it.each(['light', 'dark'])('has no problems that axe can find, %s', async (theme) => {
    document.documentElement.dataset['bsTheme'] = theme;
    await open('many');
    await expectAccessible();
  });
});
