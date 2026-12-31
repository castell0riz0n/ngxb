import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BsDateAdapter, BsDateNativeAdapter } from '@whiteink/ngxb/datepicker';
import { userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsColumn, BsDataGrid, BsFooterCell, BsGridViewState } from './public-api';

interface Crate {
  id: number;
  what: string;
  day: string | null;
  weight: number | null;
  price: number;
}

@Component({
  imports: [BsColumn, BsDataGrid, BsFooterCell],
  template: `
    <h1>Cargo</h1>
    <div style="inline-size: 700px" [dir]="dir()">
      <bs-data-grid
        aria-label="Cargo"
        footerClass="my-foot"
        [data]="data()"
        [rowId]="byId"
        [mode]="mode()"
        [totals]="totals()"
        [pageSize]="2"
        [stickyHeader]="sticky()"
        [style.block-size.px]="sticky() ? 180 : null"
        [resizable]="resizable()"
        [reorderable]="reorderable()"
        [showColumns]="reorderable()"
        [(view)]="view"
      >
        <ng-container bsColumn="what" header="What" width="200px" sortable filterable />
        <ng-container
          bsColumn="weight"
          header="Weight"
          type="number"
          [aggregate]="isSummed() ? 'sum' : null"
          filterable
        />
        <ng-container
          bsColumn="price"
          header="Price"
          type="number"
          sortable
          minWidth="90"
          [aggregate]="isSummed() ? dearest : null"
        >
          <ng-template bsFooterCell let-value>up to € {{ value }}</ng-template>
        </ng-container>
        @if (hasDay()) {
          <ng-container bsColumn="day" header="Day" type="date" [aggregate]="last()" />
        }
      </bs-data-grid>
    </div>
  `,
})
class Host {
  readonly data = signal<Crate[]>([
    { id: 1, what: 'Oak', day: '2026-12-03', weight: 1200.5, price: 30 },
    { id: 2, what: 'Pine', day: '2026-12-24', weight: 300, price: 10 },
    { id: 3, what: 'Birch', day: null, weight: null, price: 20 },
  ]);
  readonly mode = signal<'client' | 'server'>('client');
  readonly totals = signal<Record<string, unknown> | undefined>(undefined);
  readonly isSummed = signal(false);
  readonly hasDay = signal(true);
  readonly last = signal<'max' | 'count' | 'avg' | null>(null);
  readonly sticky = signal(false);
  readonly resizable = signal(false);
  readonly reorderable = signal(false);
  readonly view = signal<Partial<BsGridViewState> | undefined>(undefined);
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly byId = (crate: Crate) => crate.id;
  readonly dearest = (rows: readonly Crate[]) => Math.max(...rows.map(({ price }) => price));
}

const heads = () => [...document.querySelectorAll<HTMLElement>('thead tr:first-child th')];
const names = () => heads().map((th) => th.textContent!.trim());
const foot = () =>
  [...document.querySelectorAll('tfoot :is(td, th)')].map((one) => one.textContent!.trim());
const widths = () => heads().map((th) => Math.round(th.getBoundingClientRect().width));
const item = (name: string) =>
  [...document.querySelectorAll<HTMLButtonElement>('bs-context-menu button')].find(
    (one) => one.textContent!.trim() === name,
  )!;

/** Drags the end of a head, in the direction in which lines run. */
async function drag(page: Page<Host>, index: number, by: number, key?: string) {
  const grip = heads()[index].querySelector('.grip')!;
  const { left, top, width } = grip.getBoundingClientRect();
  const [x, y] = [left + width / 2, top + 5];
  const at = (moved: number) => ({
    bubbles: true,
    cancelable: true,
    pointerId: 1,
    isPrimary: true,
    clientX: x + (page.host.dir() === 'rtl' ? -moved : moved),
    clientY: y,
  });
  grip.dispatchEvent(new PointerEvent('pointerdown', at(0)));
  document.dispatchEvent(new PointerEvent('pointermove', at(by / 2)));
  document.dispatchEvent(new PointerEvent('pointermove', at(by)));
  await page.settle();
  if (key) await page.press(key);
  document.dispatchEvent(new PointerEvent('pointerup', at(by)));
  await page.settle();
}

/** With the keyboard, as Shift and F10 do. */
async function openMenu(page: Page<Host>, index: number) {
  const head = heads()[index];
  const target = head.querySelector('button') ?? head;
  target.focus();
  target.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
  await page.settle();
}

describe('the columns of bs-data-grid', () => {
  describe('totals', () => {
    it('are of all rows that pass the filters, and not only of the page', async () => {
      const page = await Page.open(Host);
      expect(document.querySelector('tfoot')).toBeNull();
      page.host.isSummed.set(true);
      page.host.last.set('max');
      await page.settle();
      expect(foot()).toEqual(['Total', '1,500.5', 'up to € 30', '2026/12/24']);
      expect(el('tfoot th').getAttribute('scope')).toBe('row');
      expect(el('tfoot').matches('.my-foot')).toBe(true);
      page.host.view.update((view) => ({ ...view, filters: { what: 'pine' } }));
      await page.settle();
      expect(foot().slice(1, 3)).toEqual(['300', 'up to € 10']);
      page.host.last.set('count');
      await page.settle();
      expect(foot()[3]).toBe('1');
    });

    it('leave out what is empty', async () => {
      const page = await Page.open(Host, (host) => host.last.set('count'));
      expect(foot()[3]).toBe('2');
      page.host.data.set([]);
      page.host.last.set('max');
      await page.settle();
      expect(document.querySelector('tfoot')).toBeNull();
    });

    it('come from the server in server mode', async () => {
      const page = await Page.open(Host, (host) => {
        host.mode.set('server');
        host.isSummed.set(true);
      });
      // Those of one page would be wrong.
      expect(document.querySelector('tfoot')).toBeNull();
      page.host.totals.set({ weight: 98765 });
      await page.settle();
      expect(foot()).toEqual(['Total', '98,765', '', '']);
    });

    it('stay in view with the head, and are reached with the keyboard', async () => {
      const page = await Page.open(Host, (host) => {
        host.isSummed.set(true);
        host.sticky.set(true);
      });
      const [scroller, footer] = [el('.scroll'), el('tfoot')];
      expect(footer.getBoundingClientRect().bottom).toBeCloseTo(
        scroller.getBoundingClientRect().bottom,
        0,
      );
      const last = [...document.querySelectorAll<HTMLTableRowElement>('tbody tr')].at(-1)!;
      last.cells[0].focus();
      await page.press('{ArrowDown}');
      expect(document.activeElement).toBe(el('tfoot th'));
      await expectAccessible();
    });
  });

  describe('widths', () => {
    it.each(['ltr', 'rtl'] as const)('follow the pointer, %s', async (dir) => {
      const page = await Page.open(Host, (host) => {
        host.dir.set(dir);
        host.resizable.set(true);
      });
      const before = widths();
      await drag(page, 0, 60);
      expect(widths()[0]).toBeCloseTo(before[0] + 60, -0.5);
      // The others stay as they were.
      expect(widths().slice(1)).toEqual(before.slice(1));
      expect(page.host.view()!.widths!['what']).toBe(`${before[0] + 60}px`);
      // Never so small that it is gone.
      await drag(page, 2, -900);
      expect(widths()[2]).toBe(90);
      await drag(page, 0, -900);
      expect(widths()[0]).toBe(64);
      expect(el('tbody td').scrollWidth).toBeLessThanOrEqual(64);
    });

    it('come back with Escape, and tell the app once', async () => {
      const page = await Page.open(Host, (host) => host.resizable.set(true));
      const before = widths();
      const view = page.host.view();
      await drag(page, 0, 60, '{Escape}');
      expect(widths()).toEqual(before);
      expect(page.host.view()).toBe(view);
      // A drag does not sort.
      expect(page.host.view()!.sort).toEqual([]);
    });

    it('change from the menu of a head, too', async () => {
      const page = await Page.open(Host, (host) => host.resizable.set(true));
      const before = widths();
      await openMenu(page, 0);
      await page.click(item('Wider'));
      expect(widths()[0]).toBe(before[0] + 32);
      expect(document.activeElement).toBe(heads()[0].querySelector('button'));
      await openMenu(page, 0);
      await page.click(item('Narrower'));
      expect(widths()[0]).toBe(before[0]);
      await openMenu(page, 0);
      await page.click(item('As wide as its text'));
      expect(widths()[0]).toBeLessThan(before[0]);
      const text = document.createRange();
      const cell = el('tbody td');
      text.selectNodeContents(cell);
      expect(text.getBoundingClientRect().width).toBeLessThanOrEqual(cell.clientWidth);
    });

    it('fit after a double click at the end of a head', async () => {
      const page = await Page.open(Host, (host) => host.resizable.set(true));
      const before = widths();
      await userEvent.dblClick(heads()[0].querySelector('.grip')!);
      await page.settle();
      expect(widths()[0]).toBeLessThan(before[0]);
    });
  });

  describe('order', () => {
    it('changes from the menu, and focus goes with the column', async () => {
      const page = await Page.open(Host, (host) => host.reorderable.set(true));
      await openMenu(page, 0);
      expect(item('Move towards the start').disabled).toBe(true);
      await page.click(item('Move towards the end'));
      expect(names()).toEqual(['Weight', 'What', 'Price', 'Day']);
      expect(el('tbody tr').textContent).toMatch(/1,200\.5\s*Oak/);
      expect(document.activeElement).toBe(heads()[1].querySelector('button'));
      expect(page.host.view()!.order).toEqual(['weight', 'what', 'price', 'day']);
      await openMenu(page, 1);
      await page.click(item('Hide this column'));
      expect(names()).toEqual(['Weight', 'Price', 'Day']);
      expect(page.host.view()!.hidden).toEqual(['what']);
    });

    it('leaves the menu of the browser alone when there is nothing in it', async () => {
      await Page.open(Host);
      const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true });
      heads()[0].dispatchEvent(event);
      expect(event.defaultPrevented).toBe(false);
    });
  });

  describe('the view', () => {
    const SAVED: Partial<BsGridViewState> = {
      sort: [{ field: 'price', direction: 'desc' }],
      filters: { what: 'i' },
      pageSize: 25,
      density: 'compact',
      hidden: ['day'],
      widths: { what: '300px' },
      // One that is no longer there, and one that is new since.
      order: ['gone', 'price', 'what'],
    };

    it('is brought back whole', async () => {
      const page = await Page.open(Host, (host) => host.view.set(SAVED));
      expect(names()).toEqual(['Price', 'What', 'Weight']);
      expect(
        [...document.querySelectorAll('tbody tr td:first-child')].map((td) =>
          td.textContent!.trim(),
        ),
      ).toEqual(['20', '10']);
      expect(el('table').matches('.compact')).toBe(true);
      expect(heads()[1].style.width).toBe('300px');
      // It can go into localStorage.
      expect(JSON.parse(JSON.stringify(page.host.view()))).toEqual(page.host.view());
      page.host.view.set({ ...page.host.view(), hidden: [], order: [] });
      await page.settle();
      expect(names()).toEqual(['What', 'Weight', 'Price', 'Day']);
    });

    it('waits for columns that come later, and remembers those that go', async () => {
      const saved = { hidden: ['price'], widths: { day: '222px' }, order: ['day', 'what'] };
      const page = await Page.open(Host, (host) => {
        host.hasDay.set(false);
        host.view.set(saved);
      });
      expect(names()).toEqual(['What', 'Weight']);
      expect(page.host.view()).toMatchObject({
        ...saved,
        order: ['day', 'what', 'weight', 'price'],
      });
      page.host.hasDay.set(true);
      await page.settle();
      expect(names()).toEqual(['Day', 'What', 'Weight']);
      expect(heads()[0].style.width).toBe('222px');
      page.host.view.update((view) => ({ ...view, hidden: ['day'] }));
      await page.settle();
      expect(names()).toEqual(['What', 'Weight', 'Price']);
      page.host.hasDay.set(false);
      await page.settle();
      page.host.hasDay.set(true);
      await page.settle();
      expect(names()).toEqual(['What', 'Weight', 'Price']);
      expect(page.host.view()!.widths).toEqual({ day: '222px' });
    });

    it('brings back a filter for dates that JSON has made a text', async () => {
      TestBed.configureTestingModule({
        providers: [{ provide: BsDateAdapter, useClass: BsDateNativeAdapter }],
      });
      const filters = { day: { start: new Date(2026, 11, 10), end: new Date(2026, 11, 31) } };
      const page = await Page.open(Host, (host) => {
        host.data.update((all) =>
          all.map((one) => ({ ...one, day: (one.day && new Date(`${one.day}T12:00`)) as never })),
        );
        host.view.set(JSON.parse(JSON.stringify({ filters })));
      });
      expect(
        [...document.querySelectorAll('[data-row] td:first-child')].map((td) =>
          td.textContent!.trim(),
        ),
      ).toEqual(['Pine']);
      expect(page.host.view()!.filters).toEqual(filters);
    });

    it('tells of what someone changes, and at first how it is', async () => {
      const page = await Page.open(Host);
      const first = page.host.view()!;
      expect(first).toEqual({
        sort: [],
        filters: {},
        pageSize: 2,
        density: 'comfortable',
        hidden: [],
        widths: { what: '200px' },
        groupBy: null,
        order: ['what', 'weight', 'price', 'day'],
      });
      await page.click('th button');
      expect(page.host.view()!.sort).toEqual([{ field: 'what', direction: 'asc' }]);
      page.host.view.set(first);
      await page.settle();
      expect(heads()[0].ariaSort).toBeNull();
    });
  });

  it('cuts a text that is longer than its column, in one line', async () => {
    const page = await Page.open(Host, (host) => host.resizable.set(true));
    const { offsetHeight } = el('tr[data-row]');
    page.host.data.update(([first, ...others]) => [
      { ...first, what: 'Oak from the north '.repeat(9) },
      ...others,
    ]);
    await page.settle();
    expect(el('tr[data-row]').offsetHeight).toBe(offsetHeight);
    expect(el('tr[data-row] td').offsetWidth).toBe(200);
  });
});
