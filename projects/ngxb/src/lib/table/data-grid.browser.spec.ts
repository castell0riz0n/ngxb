import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideBsConfig } from '@whiteink/ngxb';
import { BsCalendarJalali } from '@whiteink/ngxb/datepicker';
import { userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import {
  BsCell,
  BsColumn,
  BsDataGrid,
  BsFilterCell,
  BsGridQueryState,
  BsGridSort,
  BsGridToolbar,
  BsHeaderCell,
} from './public-api';

interface Trip {
  id: number;
  to: string;
  price: number | null;
  day: string;
  kind: string | number;
  paid: boolean;
}

const KINDS = [
  { value: 'bus', label: 'By bus' },
  { value: 'train', label: 'By train' },
  // Its label counts, also for a number.
  { value: 0, label: 'On foot' },
];
const CITIES = ['Isfahan', 'Shiraz', 'Yazd', 'Tabriz', 'Kerman'];
/** 25 trips, whose order is not that of any column but the first. */
const TRIPS: Trip[] = Array.from({ length: 25 }, (_, index) => ({
  id: index + 1,
  to: CITIES[index % 5],
  price: index === 3 ? null : ((index * 7) % 25) * 100 + 1000,
  day: `2026-12-${String(((index * 11) % 28) + 1).padStart(2, '0')}`,
  kind: index % 2 ? 'bus' : 'train',
  paid: index % 3 === 0,
}));

@Component({
  imports: [BsCell, BsColumn, BsDataGrid, BsFilterCell, BsGridToolbar, BsHeaderCell],
  template: `
    <h1>Trips</h1>
    <button id="before" class="btn-outline">Before</button>
    <div [dir]="dir()">
      <bs-data-grid
        aria-label="Trips"
        [data]="data()"
        [rowId]="byId"
        [(page)]="page"
        [(pageSize)]="pageSize"
        [(sort)]="sort"
        [(filters)]="filters"
        [(globalSearch)]="search"
        [enableSorting]="sorting()"
        [enableHeaderFilters]="filtering()"
        [multiSort]="multiSort()"
        [filterDebounce]="debounce()"
        [paginate]="paginate()"
        [pageSizeOptions]="[5, 10]"
        showSearch
        (queryChange)="queries.push($event)"
      >
        <ng-container bsColumn="id" header="Number" type="number" sortable />
        <ng-container bsColumn="to" header="To" sortable filterable>
          <ng-template [bsCell]="data()" let-row let-value="value">
            <b>{{ value }}</b> {{ row.id }}
          </ng-template>
        </ng-container>
        <ng-container bsColumn="price" header="Price" type="number" sortable filterable>
          <ng-template bsHeaderCell><i>Price</i> in €</ng-template>
        </ng-container>
        <ng-container
          bsColumn="kind"
          header="Kind"
          [type]="many() ? 'multiselect' : 'select'"
          [filterOptions]="kinds"
          sortable
          filterable
        />
        <ng-container bsColumn="paid" header="Paid" type="boolean" filterable />
        <ng-container bsColumn="day" header="Day" type="date" sortable filterable />
        <ng-container
          bsColumn="first"
          header="Letter"
          [value]="firstLetter"
          [hidden]="!letters()"
          filterable
          interactive
        >
          <ng-template [bsCell]="data()" let-row let-value="value">
            <button class="btn-outline letter" (click)="pressed.push(row.id)">{{ value }}</button>
          </ng-template>
          <ng-template bsFilterCell let-filter>
            <button class="btn-outline" id="only-y" (click)="filter.set(filter.value() ? '' : 'Y')">
              Only Y
            </button>
          </ng-template>
        </ng-container>
        <ng-template bsGridToolbar><button class="btn-outline" id="tool">Tool</button></ng-template>
      </bs-data-grid>
    </div>
    <button id="after" class="btn-outline">After</button>
  `,
})
class Host {
  readonly data = signal<readonly Trip[]>(TRIPS);
  readonly page = signal(1);
  readonly pageSize = signal(5);
  readonly sort = signal<readonly BsGridSort[]>([]);
  readonly filters = signal<Readonly<Record<string, unknown>>>({});
  readonly search = signal('');
  readonly sorting = signal(true);
  readonly filtering = signal(true);
  readonly multiSort = signal(true);
  readonly debounce = signal(0);
  readonly paginate = signal(true);
  readonly many = signal(false);
  readonly letters = signal(false);
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly kinds = KINDS;
  readonly queries: BsGridQueryState[] = [];
  readonly pressed: number[] = [];
  readonly byId = (row: Trip) => row.id;
  readonly firstLetter = (row: Trip) => `${row.to[0]}.`;
}

const bodyRows = () => [...document.querySelectorAll<HTMLTableRowElement>('tbody tr')];
const ids = () => bodyRows().map((row) => Number(row.cells[0].textContent));
const column = (index: number) => bodyRows().map((row) => row.cells[index].textContent!.trim());
const heads = () => [...document.querySelectorAll<HTMLTableCellElement>('th')];
const head = (index: number) => heads()[index].querySelector('button')!;
const filterCell = (index: number) =>
  document.querySelectorAll<HTMLTableRowElement>('thead tr')[1].cells[index];
const widget = (index: number) => filterCell(index).querySelector<HTMLElement>('[role=group]')!;
const total = () => el('bs-pagination [aria-live]').textContent;
const focus = () => document.activeElement!;
const isOpen = () => !!document.querySelector('bs-data-grid :popover-open');

async function type(page: Page<unknown>, field: HTMLInputElement, text: string) {
  await userEvent.fill(field, text);
  // The pause after typing, which these tests make as short as can be.
  await new Promise((resolve) => setTimeout(resolve, 20));
  await page.settle();
}

describe('bs-data-grid', () => {
  afterEach(() => document.documentElement.removeAttribute('data-bs-theme'));

  it('draws rows and columns, with templates where there are any', async () => {
    const page = await Page.open(Host);
    expect(el('table').getAttribute('aria-label')).toBe('Trips');
    expect(el('bs-data-grid').hasAttribute('aria-label')).toBe(false);
    expect(heads().map((th) => th.textContent!.trim())).toEqual([
      'Number',
      'To',
      'Price in €',
      'Kind',
      'Paid',
      'Day',
    ]);
    expect([...bodyRows()[1].cells].map((cell) => cell.textContent!.trim())).toEqual([
      '2',
      'Shiraz 2',
      '1,700',
      'By bus',
      'No',
      '2026/12/12',
    ]);
    expect(bodyRows()[1].cells[1].querySelector('b')!.textContent).toBe('Shiraz');
    // Numbers line up, digit under digit.
    const price = getComputedStyle(bodyRows()[1].cells[2]);
    expect([price.textAlign, price.fontVariantNumeric]).toEqual(['end', 'tabular-nums']);
    expect(column(2)[3]).toBe('');
    expect(el('#tool').isConnected).toBe(true);
    page.host.letters.set(true);
    await page.settle();
    expect(heads().at(-1)!.textContent!.trim()).toBe('Letter');
    expect(column(6)).toEqual(['I.', 'S.', 'Y.', 'T.', 'K.']);
  });

  it('sorts by a column: up, down, not at all', async () => {
    const page = await Page.open(Host);
    const steps: [string | null, number[]][] = [];
    for (let i = 0; i < 3; i++) {
      await page.click(head(2));
      steps.push([heads()[2].ariaSort, ids()]);
    }
    expect(steps).toEqual([
      ['ascending', [1, 19, 12, 5, 23]],
      ['descending', [8, 15, 22, 11, 18]],
      [null, [1, 2, 3, 4, 5]],
    ]);
    expect(page.host.sort()).toEqual([]);
    await page.click(head(0));
    await page.click(head(2));
    expect(page.host.sort()).toEqual([{ field: 'price', direction: 'asc' }]);
  });

  it('sorts by several columns with Shift, with the mouse and the keyboard', async () => {
    const page = await Page.open(Host);
    await page.click(head(1));
    await userEvent.keyboard('{Shift>}');
    await page.click(head(2));
    await page.click(head(2));
    await userEvent.keyboard('{/Shift}');
    expect(page.host.sort()).toEqual([
      { field: 'to', direction: 'asc' },
      { field: 'price', direction: 'desc' },
    ]);
    expect(ids()).toEqual([11, 21, 6, 16, 1]);
    expect(head(1).textContent!.replace(/\s/g, '')).toBe('To1');
    expect(head(2).textContent!.replace(/\s/g, '')).toBe('Pricein€2');
    head(3).focus();
    await page.press('{Shift>}{Enter}{/Shift}');
    expect(page.host.sort().map(({ field }) => field)).toEqual(['to', 'price', 'kind']);
    // The second goes, the others stay.
    head(2).focus();
    await page.press('{Shift>}[Space]{/Shift}');
    expect(page.host.sort().map(({ field }) => field)).toEqual(['to', 'kind']);

    page.host.multiSort.set(false);
    await page.settle();
    head(0).focus();
    await page.press('{Shift>}{Enter}{/Shift}');
    expect(page.host.sort()).toEqual([{ field: 'id', direction: 'asc' }]);
  });

  it('can do without sorting, filters and pages', async () => {
    const page = await Page.open(Host, (host) => {
      host.sorting.set(false);
      host.filtering.set(false);
      host.paginate.set(false);
    });
    expect(document.querySelectorAll('th button')).toHaveLength(0);
    expect(document.querySelectorAll('thead tr')).toHaveLength(1);
    expect(document.querySelector('bs-pagination')).toBeNull();
    expect(bodyRows()).toHaveLength(25);
    page.host.sorting.set(true);
    await page.settle();
    // "Paid" is not sortable.
    expect(heads().map((th) => !!th.querySelector('button'))).toEqual([
      true,
      true,
      true,
      true,
      false,
      true,
    ]);
  });

  it('goes from page to page, and to the first one when the rows change', async () => {
    const page = await Page.open(Host);
    expect(total()).toBe('Showing 1–5 of 25 items');
    await page.click('button[aria-label="Page 3"]');
    expect(ids()).toEqual([11, 12, 13, 14, 15]);
    await page.click(head(0));
    expect([page.host.page(), ids()[0]]).toEqual([1, 1]);

    await page.click('button[aria-label="Page 3"]');
    await userEvent.selectOptions(el('bs-pagination select'), '10');
    await page.settle();
    expect([page.host.page(), page.host.pageSize(), ids().length]).toEqual([1, 10, 10]);

    await page.click('button[aria-label="Page 3"]');
    page.host.filters.set({ kind: 'bus' });
    await page.settle();
    expect([page.host.page(), total()]).toEqual([1, 'Showing 1–10 of 12 items']);
    // An app may bring back what someone saw before.
    page.host.filters.set({});
    page.host.page.set(3);
    await page.settle();
    expect(ids()).toEqual([21, 22, 23, 24, 25]);
  });

  it('stays within the pages when rows go', async () => {
    const page = await Page.open(Host, (host) => host.page.set(5));
    expect(ids()).toEqual([21, 22, 23, 24, 25]);
    page.host.data.set(TRIPS.slice(0, 7));
    await page.settle();
    expect(ids()).toEqual([6, 7]);
    expect(page.host.queries.at(-1)!.page).toBe(2);
    expect(total()).toBe('Showing 6–7 of 7 items');
  });

  describe('filters', () => {
    it('finds a text', async () => {
      const page = await Page.open(Host);
      const field = filterCell(1).querySelector('input')!;
      await type(page, field, 'YAZ');
      expect(page.host.filters()).toEqual({ to: 'YAZ' });
      expect(ids()).toEqual([3, 8, 13, 18, 23]);
      await type(page, field, '');
      expect(page.host.filters()).toEqual({});
      page.host.filters.set({ to: 'shi' });
      await page.settle();
      expect(field.value).toBe('shi');
    });

    it('waits until someone stops typing', async () => {
      const page = await Page.open(Host, (host) => host.debounce.set(1000));
      await userEvent.type(filterCell(1).querySelector('input')!, 'ya');
      expect(page.host.filters()).toEqual({});
      await vi.waitFor(() => expect(page.host.filters()).toEqual({ to: 'ya' }));
      const number = filterCell(2).querySelector('input')!;
      await userEvent.type(number, '15');
      expect(page.host.filters()).toEqual({ to: 'ya' });
      await vi.waitFor(() =>
        expect(page.host.filters()).toEqual({ to: 'ya', price: { op: 'eq', value: 15 } }),
      );
    });

    it('compares numbers', async () => {
      const page = await Page.open(Host);
      const [operator, first] = [
        filterCell(2).querySelector('select')!,
        filterCell(2).querySelector('input')!,
      ];
      expect(filterCell(2).querySelectorAll('input')).toHaveLength(1);
      await userEvent.selectOptions(operator, 'gte');
      await page.settle();
      expect(page.host.filters()).toEqual({});
      await type(page, first, '3200');
      expect(page.host.filters()).toEqual({ price: { op: 'gte', value: 3200 } });
      expect(ids()).toEqual([8, 15, 22]);

      await userEvent.selectOptions(operator, 'between');
      await page.settle();
      // Half of it does not filter, and nothing that was written is lost.
      expect(page.host.filters()).toEqual({});
      expect(first.value).toBe('3,200');
      const second = filterCell(2).querySelectorAll('input')[1];
      head(0).focus();
      await page.settle();
      await page.click(second);
      expect(focus()).toBe(second);
      await type(page, second, '3300');
      expect(page.host.filters()).toEqual({ price: { op: 'between', value: 3200, to: 3300 } });
      expect(ids()).toEqual([15, 22]);
      await type(page, filterCell(2).querySelector('input')!, '');
      expect(page.host.filters()).toEqual({});
      // Someone may go on with the other end.
      expect(second.value).toBe('3,300');
      await type(page, filterCell(2).querySelector('input')!, '3000');
      expect(page.host.filters()).toEqual({ price: { op: 'between', value: 3000, to: 3300 } });
      page.host.filters.set({});
      await page.settle();
      expect(second.value).toBe('');
      page.host.filters.set({ price: { op: 'lt', value: 1100 } });
      await page.settle();
      expect(ids()).toEqual([1]);
      expect(filterCell(2).querySelector('select')!.value).toBe('lt');
    });

    it('chooses one option, or several', async () => {
      const page = await Page.open(Host);
      await page.click(filterCell(3).querySelector<HTMLElement>('[role=combobox]')!);
      await page.click(filterCell(3).querySelectorAll<HTMLElement>('[role=option]')[0]);
      expect(page.host.filters()).toEqual({ kind: 'bus' });
      expect(ids()).toEqual([2, 4, 6, 8, 10]);

      page.host.filters.set({});
      page.host.many.set(true);
      await page.settle();
      await page.click(filterCell(3).querySelector<HTMLElement>('[role=combobox]')!);
      const train = [...filterCell(3).querySelectorAll<HTMLElement>('[role=option]')].find((row) =>
        row.textContent!.includes('By train'),
      )!;
      await page.click(train);
      expect(page.host.filters()).toEqual({ kind: ['train'] });
      expect(ids()).toEqual([1, 3, 5, 7, 9]);
      await page.click(train);
      expect(page.host.filters()).toEqual({});
    });

    it('chooses yes or no', async () => {
      const page = await Page.open(Host);
      await page.click(filterCell(4).querySelector<HTMLElement>('[role=combobox]')!);
      const options = [...filterCell(4).querySelectorAll<HTMLElement>('[role=option]')];
      expect(options.map((option) => option.textContent!.trim())).toEqual(['Yes', 'No']);
      await page.click(options[1]);
      expect(page.host.filters()).toEqual({ paid: false });
      expect(ids()).toEqual([2, 3, 5, 6, 8]);
      await page.click(filterCell(4).querySelector<HTMLElement>('.btn-close')!);
      expect(page.host.filters()).toEqual({});
    });

    it('chooses days, in the calendar of the settings', async () => {
      TestBed.configureTestingModule({
        providers: [provideBsConfig({ datepicker: { calendar: BsCalendarJalali, locale: 'fa' } })],
      });
      const page = await Page.open(Host);
      expect(column(5)[0]).toBe('۱۴۰۵/۰۹/۱۰');
      page.host.filters.set({ day: { start: '2026-12-10', end: '2026-12-12' } });
      await page.settle();
      const field = filterCell(5).querySelector('input')!;
      expect(field.value).toBe('۱۴۰۵/۰۹/۱۹ – ۱۴۰۵/۰۹/۲۱');
      expect(column(5).every((day) => day >= '۱۴۰۵/۰۹/۱۹' && day <= '۱۴۰۵/۰۹/۲۱')).toBe(true);
      await page.click(filterCell(5).querySelector<HTMLElement>('.btn-close')!);
      expect(page.host.filters()).toEqual({});
      await page.click(field);
      const days = [...filterCell(5).querySelectorAll<HTMLElement>('[data-vc-date-btn]')];
      await page.click(days[10]);
      await page.click(days[12]);
      expect(Object.keys(page.host.filters())).toEqual(['day']);
    });

    it('chooses days with the presets of the settings', async () => {
      const day = (date: number) => ({ year: 2026, month: 12, day: date });
      TestBed.configureTestingModule({
        providers: [
          provideBsConfig({
            datepicker: {
              presets: [
                { label: 'Fair', range: () => ({ start: day(10), end: day(12) }) },
                'thisMonth',
              ],
            },
          }),
        ],
      });
      const page = await Page.open(Host);
      await page.click(filterCell(5).querySelector('input')!);
      const popup = filterCell(5).querySelector<HTMLElement>('[data-vc="calendar"]')!;
      expect(popup.scrollWidth).toBeLessThanOrEqual(popup.clientWidth);
      const { left, right } = popup.getBoundingClientRect();
      expect(left).toBeGreaterThanOrEqual(0);
      expect(right).toBeLessThanOrEqual(window.innerWidth);
      await page.click(popup.querySelector<HTMLElement>('.presets button')!);
      expect(page.host.filters()).toEqual({ day: { start: '2026-12-10', end: '2026-12-12' } });
      expect(column(5).length).toBeGreaterThan(0);
    });

    it('takes a filter that the app draws', async () => {
      const page = await Page.open(Host, (host) => host.letters.set(true));
      await page.click('#only-y');
      expect(page.host.filters()).toEqual({ first: 'Y' });
      expect(ids()).toEqual([3, 8, 13, 18, 23]);
      await page.click('#only-y');
      expect(page.host.filters()).toEqual({});
    });

    it('searches for what the cells show, and for plain numbers', async () => {
      const walk: Trip = { ...TRIPS[1], id: 99, kind: 0 };
      const page = await Page.open(Host, (host) => host.data.set([...TRIPS, walk]));
      const field = el<HTMLInputElement>('input[aria-label=Search]');
      await type(page, field, 'on foot');
      expect(ids()).toEqual([99]);
      expect(column(3)).toEqual(['On foot']);
      for (const text of ['1,700', '1700', '2026/12/12']) {
        await type(page, field, text);
        expect(ids(), text).toEqual([2, 99]);
      }
      // A column that is not there would puzzle.
      await type(page, field, 'Y.');
      expect(bodyRows()).toHaveLength(0);
      page.host.letters.set(true);
      await page.settle();
      expect(ids()).toEqual([3, 8, 13, 18, 23]);
      page.host.data.set([{ ...walk, to: 'x', kind: 'plane' }]);
      await type(page, field, 'X');
      expect(ids()).toEqual([99]);
      await type(page, field, 'true');
      expect(bodyRows()).toHaveLength(0);
    });

    it('searches in all columns', async () => {
      const page = await Page.open(Host);
      await type(page, el<HTMLInputElement>('input[aria-label=Search]'), 'by train');
      expect(page.host.search()).toBe('by train');
      expect(total()).toBe('Showing 1–5 of 13 items');
      await type(page, el<HTMLInputElement>('input[aria-label=Search]'), 'nothing');
      expect(bodyRows()).toHaveLength(0);
    });
  });

  it('tells the app each change of the query once', async () => {
    const page = await Page.open(Host, (host) => host.page.set(2));
    expect(page.host.queries).toEqual([]);
    await page.click(head(2));
    expect(page.host.queries).toEqual([
      { page: 1, pageSize: 5, sort: [{ field: 'price', direction: 'asc' }], filters: {} },
    ]);
    page.host.search.set('bus');
    page.host.filters.set({ to: 'a' });
    page.host.data.set([...TRIPS]);
    await page.settle();
    expect(page.host.queries).toHaveLength(2);
    expect(page.host.queries[1]).toEqual({
      page: 1,
      pageSize: 5,
      sort: [{ field: 'price', direction: 'asc' }],
      filters: { to: 'a' },
      globalSearch: 'bus',
    });
  });

  describe('keyboard', () => {
    it.each([
      ['ltr', '{ArrowRight}', '{ArrowLeft}'],
      ['rtl', '{ArrowLeft}', '{ArrowRight}'],
    ] as const)('goes from cell to cell, %s', async (dir, next, previous) => {
      const page = await Page.open(Host, (host) => host.dir.set(dir));
      head(0).focus();
      await page.press(next);
      expect(focus()).toBe(head(1));
      await page.press('{ArrowDown}');
      expect(focus()).toBe(widget(1));
      await page.press(next);
      expect(focus()).toBe(widget(2));
      await page.press('{ArrowDown}');
      expect(focus()).toBe(bodyRows()[0].cells[2]);
      await page.press(previous);
      await page.press('{End}');
      expect(focus()).toBe(bodyRows()[0].cells[5]);
    });

    it('goes ten rows further or back', async () => {
      const page = await Page.open(Host, (host) => host.paginate.set(false));
      head(1).focus();
      const seen: number[] = [];
      for (const key of ['Down', 'Down', 'Down', 'Down', 'Up', 'Up', 'Up']) {
        await page.press(`{Page${key}}`);
        const cell = focus() as HTMLTableCellElement;
        expect(cell.cellIndex).toBe(1);
        seen.push(bodyRows().indexOf(cell.parentElement as HTMLTableRowElement));
      }
      expect(seen).toEqual([9, 19, 24, 24, 14, 4, 0]);
      await page.press('{ArrowDown}');
      expect(focus()).toBe(bodyRows()[1].cells[1]);
    });

    it('goes into a filter to write, and comes back', async () => {
      const page = await Page.open(Host);
      widget(1).focus();
      await page.press('{Enter}');
      const field = filterCell(1).querySelector('input')!;
      expect(focus()).toBe(field);
      await page.press('ab{ArrowLeft}{Home}{PageDown}');
      expect(focus()).toBe(field);
      // First it empties the field, and then it leaves.
      await page.press('{Escape}');
      expect([focus() === field, field.value]).toEqual([true, '']);
      await page.press('{Escape}');
      expect(focus()).toBe(widget(1));
      await page.press('{ArrowRight}');
      expect(focus()).toBe(widget(2));
    });

    it.each([
      [1, 'y', 'y'],
      [1, 'ی', 'ی'],
      [2, '7', '7'],
    ])('begins to write in filter %i with %s', async (index, key, wanted) => {
      const page = await Page.open(Host, (host) => host.debounce.set(5000));
      widget(index).focus();
      // Letters that are not on an English keyboard come without a `keydown` in these tests.
      const isLatin = key < 'z';
      if (!isLatin)
        widget(index).dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
      await page.press(key);
      expect((focus() as HTMLInputElement).value).toBe(wanted);
      await page.press('{ArrowUp}');
      expect(filterCell(index).contains(focus())).toBe(true);
    });

    it.each([
      [3, '{ArrowDown}'],
      [5, ''],
    ])('closes a popup in filter %i before it leaves', async (index, open) => {
      const page = await Page.open(Host);
      widget(index).focus();
      await page.press('{Enter}');
      if (open) await page.press(open);
      expect(isOpen()).toBe(true);
      await page.press('{ArrowDown}');
      expect(widget(index).contains(focus())).toBe(true);
      await page.press('{Escape}');
      await vi.waitFor(() => expect(isOpen()).toBe(false));
      expect(focus()).not.toBe(widget(index));
      expect(widget(index).contains(focus())).toBe(true);
      await page.press('{Escape}');
      expect(focus()).toBe(widget(index));
    });

    it('goes into a cell with a button', async () => {
      const page = await Page.open(Host, (host) => host.letters.set(true));
      const cell = bodyRows()[1].cells[6];
      bodyRows()[1].cells[5].focus();
      await page.press('{ArrowRight}');
      expect(cell.contains(focus())).toBe(true);
      expect(focus().tagName).not.toBe('BUTTON');
      await page.press('{Enter}');
      expect(focus()).toBe(cell.querySelector('button'));
      await page.press('{Enter}');
      expect(page.host.pressed).toEqual([2]);
      await page.press('{Escape}');
      await page.press('{ArrowDown}');
      expect(bodyRows()[2].cells[6].contains(focus())).toBe(true);
      // The mouse needs none of this.
      await page.click(bodyRows()[3].cells[6].querySelector('button')!);
      expect(page.host.pressed).toEqual([2, 4]);
    });

    it('is one stop for Tab, whatever is in it', async () => {
      const page = await Page.open(Host, (host) => {
        host.letters.set(true);
        host.filters.set({ price: { op: 'between', value: 1, to: 9999 }, to: 'a' });
      });
      const stops = async () => {
        el('input[aria-label=Search]').focus();
        await userEvent.tab();
        const inside: Element[] = [];
        while (focus().closest('table')) {
          inside.push(focus());
          await userEvent.tab();
        }
        return inside.length;
      };
      expect(await stops()).toBe(1);
      await page.click('button[aria-label="Page 2"]');
      expect(await stops()).toBe(1);
      // Inside a filter, Tab goes through its fields.
      widget(2).focus();
      await page.press('{Enter}');
      const fields = filterCell(2).querySelectorAll<HTMLElement>('select, input');
      expect(focus()).toBe(fields[1]);
      await userEvent.tab();
      expect(focus()).toBe(fields[2]);
    });

    it('has a stop for Tab after the rows have changed', async () => {
      const page = await Page.open(Host);
      bodyRows()[4].cells[1].focus();
      await page.settle();
      page.host.data.set(TRIPS.slice(20, 22));
      await page.settle();
      await vi.waitFor(() =>
        expect(document.querySelectorAll('table [tabindex="0"]')).toHaveLength(1),
      );
    });
  });

  it('writes its texts as in the settings', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideBsConfig({
          grid: {
            locale: 'fa',
            labels: { yes: 'بله', search: 'جستجو', filter: (h) => `فیلتر ${h}` },
          },
        }),
      ],
    });
    await Page.open(Host);
    expect(column(4)[0]).toBe('بله');
    expect(column(2)[0]).toBe('۱٬۰۰۰');
    expect(widget(1).ariaLabel).toBe('فیلتر To');
    expect(document.querySelector('input[aria-label="جستجو"]')).not.toBeNull();
  });

  it.each(['light', 'dark'])('is accessible in %s', async (theme) => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    await Page.open(Host, (host) => {
      host.letters.set(true);
      host.sort.set([{ field: 'to', direction: 'asc' }]);
      host.filters.set({ price: { op: 'between', value: 1, to: 9999 } });
    });
    await expectAccessible();
  });
});
