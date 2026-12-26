import { Component, signal } from '@angular/core';
import { userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import {
  BsColumn,
  BsDataGrid,
  BsGridEmpty,
  BsGridError,
  BsGridLoading,
  BsGridQueryState,
  BsRowDetail,
} from './public-api';

interface Trip {
  id: number;
  to: string;
}

const trips = (from: number, count: number): Trip[] =>
  Array.from({ length: count }, (_, index) => ({ id: from + index, to: `City ${from + index}` }));

@Component({
  imports: [BsColumn, BsDataGrid, BsGridEmpty, BsGridError, BsGridLoading, BsRowDetail],
  template: `
    <h1>Trips</h1>
    <bs-data-grid
      aria-label="Trips"
      [data]="data()"
      [rowId]="byId"
      [mode]="mode()"
      [total]="total()"
      [loading]="loading()"
      [error]="error()"
      [selectable]="selectable()"
      [(selection)]="chosen"
      [(expanded)]="expanded"
      [(page)]="page"
      [pageSize]="3"
      [filterDebounce]="0"
      (queryChange)="queries.push($event)"
      (retry)="retries.set(retries() + 1)"
    >
      <ng-container bsColumn="id" header="Number" type="number" sortable />
      <ng-container bsColumn="to" header="To" filterable />
      @if (slots()) {
        <ng-template bsGridEmpty>Nothing <a href="#new">New trip</a></ng-template>
        <ng-template bsGridLoading>Please wait</ng-template>
        <ng-template bsGridError let-error let-retry="retry">
          {{ error }} <button class="btn-outline" (click)="retry()">Once more</button>
        </ng-template>
      }
      @if (details()) {
        <ng-template [bsRowDetail]="data()" let-trip>
          <p>About {{ trip.to }}</p>
          <button class="btn-outline">Change</button> <button class="btn-outline">More</button>
        </ng-template>
      }
    </bs-data-grid>
    <button class="btn-outline" id="after">After</button>
  `,
})
class Host {
  readonly data = signal<readonly Trip[]>(trips(1, 8));
  readonly mode = signal<'client' | 'server'>('client');
  readonly total = signal<number | undefined>(undefined);
  readonly loading = signal(false);
  readonly error = signal<unknown>(undefined);
  readonly selectable = signal<false | 'single' | 'multiple'>(false);
  readonly chosen = signal<readonly unknown[]>([]);
  readonly expanded = signal<readonly unknown[]>([]);
  readonly page = signal(1);
  readonly slots = signal(false);
  readonly details = signal(false);
  readonly queries: BsGridQueryState[] = [];
  readonly retries = signal(0);
  readonly byId = (trip: Trip) => trip.id;
}

const rows = () => [...document.querySelectorAll<HTMLTableRowElement>('tbody tr')];
const texts = () => rows().map((row) => row.textContent!.trim().replace(/\s+/g, ' '));
const state = () => document.querySelector('bs-data-grid .state')?.textContent!.trim();
const boxes = () => [...document.querySelectorAll<HTMLInputElement>('table input[type=checkbox]')];
const togglers = () => [...document.querySelectorAll<HTMLElement>('tbody [aria-expanded]')];
const next = () => el('button[aria-label="Next page"]');
const focus = () => document.activeElement!;

describe('the rows of bs-data-grid', () => {
  describe('from a server', () => {
    const open = (set?: (host: Host) => void) =>
      Page.open(Host, (host) => {
        host.mode.set('server');
        host.data.set([]);
        set?.(host);
      });

    it('asks once at first, and then for each change', async () => {
      const page = await open((host) => host.page.set(2));
      const query = { page: 2, pageSize: 3, sort: [], filters: {} };
      expect(page.host.queries).toEqual([query]);
      page.host.data.set(trips(4, 3));
      page.host.total.set(8);
      await page.settle();
      expect(page.host.queries).toHaveLength(1);
      await page.click(next());
      expect(page.host.queries.slice(1)).toEqual([{ ...query, page: 3 }]);
      await page.click('th button');
      expect(page.host.queries.slice(2)).toEqual([
        { ...query, page: 1, sort: [{ field: 'id', direction: 'asc' }] },
      ]);
    });

    it('shows the rows as they come', async () => {
      await open((host) => {
        host.data.set([trips(9, 1)[0], ...trips(2, 3)]);
        host.total.set(1420);
        host.page.set(4);
      });
      expect(texts()).toEqual(['9 City 9', '2 City 2', '3 City 3', '4 City 4']);
      expect(el('bs-pagination [aria-live]').textContent).toBe('Showing 10–12 of 1,420 items');
    });

    it('asks for the last page when there are fewer now', async () => {
      const page = await open((host) => {
        host.total.set(8);
        host.page.set(3);
      });
      page.host.total.set(6);
      await page.settle();
      expect(page.host.queries.map((query) => query.page)).toEqual([3, 2]);
    });

    it('draws empty rows at first, and dims the old ones later', async () => {
      const page = await open((host) => host.loading.set(true));
      const table = el<HTMLTableElement>('table');
      expect(table.getAttribute('aria-busy')).toBe('true');
      expect(rows()).toHaveLength(3);
      expect(rows().every((row) => row.ariaHidden === 'true')).toBe(true);
      expect(document.querySelectorAll('.placeholder')).toHaveLength(6);
      expect(el('bs-data-grid > [role=status]').textContent!.trim()).toBe('Loading');
      // Nobody knows yet how many there are.
      expect(document.querySelector('bs-pagination [aria-live]')?.textContent ?? '').toBe('');
      const height = table.offsetHeight;

      page.host.data.set(trips(1, 3));
      page.host.total.set(8);
      page.host.loading.set(false);
      await page.settle();
      expect(table.getAttribute('aria-busy')).toBeNull();
      expect(document.querySelectorAll('.placeholder')).toHaveLength(0);
      expect(Math.abs(table.offsetHeight - height)).toBeLessThanOrEqual(1);
      expect(getComputedStyle(table.tBodies[0]).opacity).toBe('1');

      page.host.loading.set(true);
      await page.settle();
      expect(texts()).toEqual(['1 City 1', '2 City 2', '3 City 3']);
      await vi.waitFor(() =>
        expect(Number(getComputedStyle(table.tBodies[0]).opacity)).toBeLessThan(0.7),
      );
    });

    it('tells what went wrong, and tries again', async () => {
      const page = await open((host) => host.error.set(new Error('500')));
      expect(el('bs-data-grid [role=alert]').textContent).toContain('could not be loaded');
      expect(rows()).toHaveLength(0);
      el('[role=alert] button').focus();
      await page.press('{Enter}');
      expect(page.host.retries()).toBe(1);
      page.host.error.set(undefined);
      page.host.loading.set(true);
      await page.settle();
      expect(document.querySelector('[role=alert]')).toBeNull();
      // The button is gone, and the keyboard goes on in the table.
      expect(focus().closest('table')).toBe(el('table'));
    });

    it('does not show old rows under a new error', async () => {
      const page = await open((host) => host.data.set(trips(1, 3)));
      page.host.error.set('No network');
      await page.settle();
      expect([rows().length, !!document.querySelector('[role=alert]')]).toEqual([0, true]);
      expect(state()).not.toContain('No items');
      expect(document.querySelector('bs-pagination [aria-live]')?.textContent ?? '').toBe('');
    });

    it('warns when rows have no id to be known by', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      @Component({
        imports: [BsColumn, BsDataGrid],
        template: `<bs-data-grid [data]="[]" mode="server" selectable="multiple" aria-label="x">
          <ng-container bsColumn="a" />
        </bs-data-grid>`,
      })
      class NoId {}
      await Page.open(NoId);
      expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('rowId'));
      warn.mockClear();
      await open((host) => host.selectable.set('multiple'));
      expect(warn).not.toHaveBeenCalled();
      warn.mockRestore();
    });
  });

  it('says when there is nothing', async () => {
    const page = await Page.open(Host, (host) => host.data.set([]));
    expect(rows()).toHaveLength(0);
    expect(state()).toBe('No items');
    page.host.data.set(trips(1, 1));
    await page.settle();
    expect(state()).toBeUndefined();
  });

  it('takes templates for all of these', async () => {
    const page = await Page.open(Host, (host) => {
      host.slots.set(true);
      host.data.set([]);
    });
    expect(state()).toBe('Nothing New trip');
    page.host.loading.set(true);
    await page.settle();
    expect([rows().length, state()]).toEqual([0, 'Please wait']);
    page.host.loading.set(false);
    page.host.error.set('No network');
    await page.settle();
    expect(state()).toBe('No network Once more');
    await page.click('.state button');
    expect(page.host.retries()).toBe(1);
  });

  describe('chosen', () => {
    const open = (set?: (host: Host) => void) =>
      Page.open(Host, (host) => {
        host.selectable.set('multiple');
        set?.(host);
      });
    const marks = () => rows().map((row) => row.getAttribute('aria-selected'));

    it('chooses rows, one by one or the whole page', async () => {
      const page = await open();
      expect(marks()).toEqual(['false', 'false', 'false']);
      await page.click(boxes()[2]);
      expect(page.host.chosen()).toEqual([2]);
      expect(marks()).toEqual(['false', 'true', 'false']);
      expect([boxes()[0].checked, boxes()[0].indeterminate]).toEqual([false, true]);

      await page.click(next());
      expect([boxes()[0].checked, boxes()[0].indeterminate]).toEqual([false, false]);
      await page.click(boxes()[0]);
      expect(page.host.chosen()).toEqual([2, 4, 5, 6]);
      expect(boxes().every((box) => box.checked && !box.indeterminate)).toBe(true);
      await page.click(boxes()[1]);
      expect(page.host.chosen()).toEqual([2, 5, 6]);
      // From "some" it goes to "all", and then to none of this page.
      await page.click(boxes()[0]);
      expect(page.host.chosen()).toEqual([2, 5, 6, 4]);
      await page.click(boxes()[0]);
      expect(page.host.chosen()).toEqual([2]);
    });

    it('chooses one at most', async () => {
      const page = await open((host) => host.selectable.set('single'));
      expect(boxes()).toHaveLength(3);
      await page.click(boxes()[0]);
      await page.click(boxes()[1]);
      expect(page.host.chosen()).toEqual([2]);
      expect(boxes().map((box) => box.checked)).toEqual([false, true, false]);
      await page.click(boxes()[1]);
      expect(page.host.chosen()).toEqual([]);
    });

    it('works with the keyboard, and each box has a name', async () => {
      const page = await open((host) => host.page.set(2));
      boxes()[0].focus();
      await page.press('{ArrowDown}');
      await page.press('{ArrowDown}');
      expect(focus()).toBe(boxes()[1]);
      await page.press('[Space]');
      expect(page.host.chosen()).toEqual([4]);
      await page.press('{ArrowRight}');
      expect(focus().textContent!.trim()).toBe('4');
      expect(boxes().map((box) => box.ariaLabel)).toEqual([
        'Select all rows of this page',
        'Select row 4',
        'Select row 5',
        'Select row 6',
      ]);
    });

    it('forgets rows that go, but not those that have not come yet', async () => {
      const page = await open((host) => {
        host.data.set([]);
        host.chosen.set([2, 3]);
      });
      expect(page.host.chosen()).toEqual([2, 3]);
      page.host.data.set(trips(1, 3));
      await page.settle();
      expect(page.host.chosen()).toEqual([2, 3]);
      expect(boxes().map((box) => box.checked)).toEqual([false, false, true, true]);
      page.host.data.set([...trips(3, 1), ...trips(1, 1)]);
      await page.settle();
      expect(page.host.chosen()).toEqual([3]);

      page.host.mode.set('server');
      page.host.data.set(trips(7, 3));
      await page.settle();
      expect(page.host.chosen()).toEqual([3]);
    });
  });

  describe('with details', () => {
    const open = (set?: (host: Host) => void) =>
      Page.open(Host, (host) => {
        host.details.set(true);
        set?.(host);
      });

    it('opens and closes them', async () => {
      const page = await open();
      expect(togglers().map((button) => button.ariaExpanded)).toEqual(['false', 'false', 'false']);
      expect(togglers()[0].ariaLabel).toBe('Details of row 1');
      await page.click(togglers()[1]);
      expect(page.host.expanded()).toEqual([2]);
      expect(texts()).toEqual(['1 City 1', '2 City 2', 'About City 2ChangeMore', '3 City 3']);
      const id = togglers()[1].getAttribute('aria-controls')!;
      expect(rows()[2].contains(document.getElementById(id))).toBe(true);
      expect(togglers()[0].hasAttribute('aria-controls')).toBe(false);
      expect(rows()[2].cells[0].colSpan).toBe(3);
      await page.click(togglers()[0]);
      await page.click(togglers()[1]);
      expect(page.host.expanded()).toEqual([1]);
    });

    it('goes through them with the keyboard', async () => {
      const page = await open((host) => {
        host.selectable.set('multiple');
        host.expanded.set([1]);
      });
      rows()[0].cells[2].focus();
      await page.press('{ArrowDown}');
      const group = rows()[1].querySelector<HTMLElement>('[role=group]')!;
      expect(focus()).toBe(group);
      expect(group.ariaLabel).toBe('Details of row 1');
      await page.press('{ArrowDown}');
      expect(rows()[2].contains(focus())).toBe(true);
      await page.press('{ArrowUp}');
      await page.press('{Enter}');
      expect(focus().textContent).toBe('Change');
      await userEvent.tab();
      expect(focus().textContent).toBe('More');
      await page.press('{Escape}');
      expect(focus()).toBe(group);
      // One stop for the whole table.
      await userEvent.tab();
      expect(focus().closest('table')).toBeNull();
      // Details are no rows of their own for Page Down.
      rows()[0].cells[2].focus();
      await page.press('{PageDown}');
      expect(focus()).toBe(rows().at(-1)!.cells[2]);
      await page.press('{PageUp}');
      expect(focus()).toBe(rows()[0].cells[2]);
    });
  });

  it.each([
    ['open', (host: Host) => host.expanded.set([1])],
    ['loading', (host: Host) => (host.data.set([]), host.loading.set(true))],
    ['failed', (host: Host) => host.error.set('x')],
    ['empty', (host: Host) => host.data.set([])],
  ] as const)('is accessible: %s', async (_, set) => {
    await Page.open(Host, (host) => {
      host.details.set(true);
      host.selectable.set('multiple');
      host.chosen.set([2]);
      set(host);
    });
    await expectAccessible();
  });
});

interface Order {
  id: number;
  name: string;
  lines: { id: number; what: string }[];
}

@Component({
  imports: [BsColumn, BsDataGrid, BsRowDetail],
  template: `
    <bs-data-grid aria-label="Orders" [data]="data()" [rowId]="byId" [expanded]="[1]">
      <ng-container bsColumn="name" header="Name" editable />
      <ng-template [bsRowDetail]="data()" let-order>
        <bs-data-grid aria-label="Lines" [data]="order.lines" [rowId]="byId">
          <ng-container bsColumn="what" header="What" editable />
        </bs-data-grid>
      </ng-template>
    </bs-data-grid>
  `,
})
class NestedHost {
  readonly data = signal<Order[]>([
    { id: 1, name: 'First', lines: [{ id: 7, what: 'Oak' }] },
    { id: 2, name: 'Second', lines: [] },
  ]);
  readonly byId = (row: { id: number }) => row.id;
}

it('keeps the focus in its own rows when there is a grid in its details', async () => {
  const page = await Page.open(NestedHost);
  const second = () =>
    [...document.querySelectorAll<HTMLElement>('button.edit')].find(
      (button) => button.textContent!.trim() === 'Second',
    )!;
  second().focus();
  await page.press('{Enter}');
  expect((focus() as HTMLInputElement).value).toBe('Second');
  await page.press('{Escape}');
  expect(focus()).toBe(second());
});
