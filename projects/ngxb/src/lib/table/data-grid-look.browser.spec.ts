import { Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BsDateAdapter, BsDateNativeAdapter } from '@whiteink/ngxb/datepicker';
import { page as browser, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsCell, BsColumn, BsDataGrid, BsGridDensity, BsRowDetail } from './public-api';

interface Trip {
  id: number;
  to: string;
  kind: number;
  day: Date | string | null;
  price: number;
  note: string;
}

const TRIPS: Trip[] = Array.from({ length: 30 }, (_, index) => ({
  id: index + 1,
  to: `City ${index + 1}`,
  kind: index % 2,
  day: index ? null : new Date(2026, 11, 26, 23, 30),
  price: index - 2,
  note: index ? `Note, ${index}` : '=1+1',
}));

@Component({
  imports: [BsCell, BsColumn, BsDataGrid, BsRowDetail],
  template: `
    <h1>Trips</h1>
    <div [style.inline-size.px]="room()" [dir]="dir()">
      <bs-data-grid
        aria-label="Trips"
        [style.max-block-size.px]="stickyHeader() ? 300 : null"
        [data]="data()"
        [rowId]="byId"
        [mode]="mode()"
        [stickyHeader]="stickyHeader()"
        [selectable]="selectable()"
        [(selection)]="chosen"
        [(density)]="density"
        [showColumns]="tools()"
        [showDensity]="tools()"
        [showExport]="tools()"
        [pageSize]="20"
        [enableHeaderFilters]="filters()"
      >
        <ng-container
          bsColumn="to"
          header="To"
          sortable
          width="8rem"
          [sticky]="sticky() ? 'start' : null"
        />
        <ng-container
          bsColumn="kind"
          header="Kind"
          type="select"
          filterable
          [filterOptions]="kinds"
        />
        <ng-container
          bsColumn="day"
          header="Day"
          type="date"
          filterable
          width="12rem"
          [sticky]="sticky() ? 'start' : null"
        />
        <ng-container bsColumn="note" header="Note" width="20rem" [(hidden)]="noNote" />
        <ng-container
          bsColumn="price"
          header="Price"
          type="number"
          width="8rem"
          [sticky]="twoEnds() ? 'end' : null"
        >
          <ng-template [bsCell]="data()" let-value="value">€ {{ value }}</ng-template>
        </ng-container>
        <ng-container
          bsColumn="id"
          [header]="idName()"
          [exportValue]="numbered"
          [sticky]="sticky() ? 'end' : null"
        />
        @if (details()) {
          <ng-template [bsRowDetail]="data()" let-trip>About {{ trip.to }}</ng-template>
        }
      </bs-data-grid>
    </div>
  `,
})
class Host {
  readonly data = signal<readonly Trip[]>(TRIPS);
  readonly mode = signal<'client' | 'server'>('client');
  readonly stickyHeader = signal(false);
  readonly room = signal<number | null>(420);
  readonly sticky = signal(false);
  readonly twoEnds = signal(false);
  readonly details = signal(false);
  readonly selectable = signal<false | 'multiple'>(false);
  readonly chosen = signal<readonly unknown[]>([]);
  readonly density = signal<BsGridDensity>('comfortable');
  readonly tools = signal(false);
  readonly filters = signal(false);
  readonly idName = signal('');
  readonly noNote = signal(false);
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly kinds = [
    { value: 0, label: 'Bus' },
    { value: 1, label: 'Train' },
  ];
  readonly byId = (trip: Trip) => trip.id;
  readonly numbered = (trip: Trip) => `No. ${trip.id}`;
  readonly grid = viewChild.required<BsDataGrid<Trip>>(BsDataGrid);
}

const box = (element: Element) => element.getBoundingClientRect();
const scroller = () => el('.scroll');
const rows = () => [...document.querySelectorAll<HTMLTableRowElement>('tbody tr')];
/** Whether someone sees where it begins. */
const isOnTop = (element: Element) => {
  const { left, top, height } = box(element);
  return element.contains(document.elementFromPoint(left + 10, top + height / 2));
};
const focus = () => document.activeElement!;
const heads = () => [...document.querySelectorAll('th')].map((th) => th.textContent!.trim());

describe('how bs-data-grid looks', () => {
  it('keeps the head in view', async () => {
    const page = await Page.open(Host, (host) => host.stickyHeader.set(true));
    expect(box(el('bs-data-grid')).height).toBeLessThanOrEqual(300);
    // The pages below stay in view, too.
    expect(box(el('bs-pagination')).bottom).toBeLessThanOrEqual(box(el('bs-data-grid')).bottom + 1);
    scroller().scrollTop = 200;
    await page.settle();
    expect(box(el('thead')).top).toBeCloseTo(box(scroller()).top, 0);

    // What has focus is not under it.
    rows()[8].cells[1].focus();
    for (let row = 7; row > 1; row--) {
      await page.press('{ArrowUp}');
      expect(focus()).toBe(rows()[row].cells[1]);
      // WebKit scrolls in the next frame.
      await vi.waitFor(() => expect(isOnTop(focus()), `row ${row}`).toBe(true));
    }
  });

  it('knows how high the head is before the browser tells of sizes', async () => {
    // A busy one tells late, and what had focus by then stayed under the head.
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {}
        unobserve() {}
        disconnect() {}
      },
    );
    onTestFinished(() => void vi.unstubAllGlobals());
    await Page.open(Host, (host) => host.stickyHeader.set(true));
    const { height } = box(el('thead'));
    expect(height).toBeGreaterThan(20);
    expect(parseFloat(getComputedStyle(scroller()).scrollPaddingTop)).toBeCloseTo(height, 0);
  });

  it.each(['ltr', 'rtl'] as const)('keeps columns in view at both sides, %s', async (dir) => {
    const page = await Page.open(Host, (host) => {
      host.dir.set(dir);
      host.sticky.set(true);
      host.twoEnds.set(true);
      host.selectable.set('multiple');
      host.details.set(true);
    });
    const side = dir === 'ltr' ? 1 : -1;
    // How far a cell is from the side where lines begin, and where it ends.
    const start = (cell: Element) =>
      side > 0 ? box(cell).left - box(scroller()).left : box(scroller()).right - box(cell).right;
    const end = (cell: Element) =>
      side > 0 ? box(scroller()).right - box(cell).right : box(cell).left - box(scroller()).left;
    await vi.waitFor(() => expect(end(rows()[0].cells[7])).toBeCloseTo(0, 0));
    scroller().scrollLeft = side * 400;
    await page.settle();
    const check = ({ cells }: HTMLTableRowElement) => {
      expect(start(cells[0])).toBeCloseTo(0, 0);
      expect(start(cells[1])).toBeCloseTo(box(cells[0]).width, 0);
      expect(start(cells[2])).toBeCloseTo(box(cells[0]).width + box(cells[1]).width, 0);
      const three = box(cells[0]).width + box(cells[1]).width + box(cells[2]).width;
      expect(start(cells[4])).toBeCloseTo(three, 0);
      expect(end(cells[7])).toBeCloseTo(0, 0);
      expect(end(cells[6])).toBeCloseTo(box(cells[7]).width, 0);
      expect(start(cells[3])).toBeLessThan(0);
    };
    // The widths are measured after the first picture.
    for (const row of [el<HTMLTableRowElement>('thead tr'), rows()[3]])
      await vi.waitFor(() => check(row));
  });

  it.each([
    ['ltr', 'Kind', '[role=listbox]'],
    ['rtl', 'Kind', '[role=listbox]'],
    ['ltr', 'Day', '[role=dialog]'],
    ['rtl', 'Day', '[role=dialog]'],
  ] as const)('opens a filter over the grid that scrolls, %s, %s', async (dir, name, popup) => {
    const { innerWidth, innerHeight } = window;
    await browser.viewport(1000, 800);
    onTestFinished(() => browser.viewport(innerWidth, innerHeight));
    const page = await Page.open(Host, (host) => {
      host.dir.set(dir);
      host.filters.set(true);
      host.stickyHeader.set(true);
      host.sticky.set(true);
      host.room.set(700);
    });
    scroller().scrollTop = 100;
    await page.settle();
    const group = [...document.querySelectorAll('thead [role=group]')].find((it) =>
      it.ariaLabel!.includes(name),
    )!;
    const control = group.querySelector<HTMLElement>('[role=combobox], [aria-haspopup]')!;
    await page.click(control);
    const shown = await vi.waitFor(() => {
      const found = [...document.querySelectorAll(popup)].find((it) => box(it).height > 20);
      return found ?? Promise.reject(new Error('It is not open.'));
    });
    await vi.waitFor(() => {
      const [list, field] = [box(shown), box(group)];
      // Under its field, and not cut off by the box that scrolls.
      expect(list.top - field.bottom).toBeGreaterThan(-4);
      expect(list.top - field.bottom).toBeLessThan(24);
      expect(list.left).toBeLessThan(field.right);
      expect(list.right).toBeGreaterThan(field.left);
      const middle = document.elementFromPoint(
        list.left + list.width / 2,
        list.top + list.height / 2,
      );
      expect(shown.contains(middle)).toBe(true);
    });
  });

  it.each(['flex', 'inline-block'])(
    'has a width in a parent that is as wide as it, %s',
    async (display) => {
      const page = await Page.open(Host, (host) => host.room.set(null));
      el('bs-data-grid').parentElement!.style.display = display;
      await page.settle();
      expect(box(scroller()).width).toBeGreaterThan(300);
    },
  );

  it('keeps details in view when the table scrolls sideways', async () => {
    const page = await Page.open(Host, (host) => host.details.set(true));
    await page.click('tbody [aria-expanded]');
    scroller().scrollLeft = 300;
    await page.settle();
    const details = el('tbody [role=group]');
    expect(box(details).left).toBeGreaterThanOrEqual(box(scroller()).left);
    expect(box(details).right).toBeLessThanOrEqual(box(scroller()).right);
    // Also in a smaller window.
    page.host.room.set(300);
    await page.settle();
    await vi.waitFor(() => {
      expect(box(details).width).toBeGreaterThan(200);
      expect(box(details).right).toBeLessThanOrEqual(box(scroller()).right);
    });
  });

  it('does not hide what has focus under a sticky column', async () => {
    const { innerWidth, innerHeight } = window;
    await browser.viewport(1000, 700);
    onTestFinished(() => browser.viewport(innerWidth, innerHeight));
    const page = await Page.open(Host, (host) => {
      host.sticky.set(true);
      host.room.set(760);
    });
    // The grid knows how wide its columns are one frame after it is there.
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    scroller().scrollLeft = 9999;
    rows()[1].cells[4].focus();
    const { cells } = rows()[1];
    for (const [key, index] of [
      ['Left', 3],
      ['Left', 2],
      ['Left', 1],
      ['Right', 2],
      ['Right', 3],
      ['Right', 4],
    ] as const) {
      await page.press(`{Arrow${key}}`);
      expect(focus()).toBe(cells[index]);
      expect(isOnTop(focus()), `cell ${index}`).toBe(true);
    }
    expect(box(cells[4]).right).toBeLessThanOrEqual(box(cells[5]).left + 1);
    // A click moves nothing away from the pointer, and the keys after it work as before.
    scroller().scrollLeft = 92;
    const covered = scroller().scrollLeft;
    await userEvent.click(cells[3], { position: { x: box(cells[3]).width - 20, y: 10 } });
    expect(focus()).toBe(cells[3]);
    expect(scroller().scrollLeft).toBe(covered);
    await page.press('{ArrowRight}');
    await page.press('{ArrowLeft}');
    expect(isOnTop(cells[3])).toBe(true);
    // From right to left it is the other way round.
    page.host.dir.set('rtl');
    await page.settle();
    cells[4].focus();
    scroller().scrollLeft = -9999;
    await page.press('{ArrowRight}');
    expect(focus()).toBe(cells[3]);
    expect(box(cells[3]).right).toBeLessThanOrEqual(box(cells[2]).left + 1);
  });

  it('has three densities', async () => {
    const page = await Page.open(Host);
    const heights: number[] = [];
    for (const density of ['compact', 'comfortable', 'spacious'] as const) {
      page.host.density.set(density);
      await page.settle();
      heights.push(box(rows()[0]).height);
    }
    expect(heights[1] - heights[0]).toBeGreaterThanOrEqual(7);
    expect(heights[2] - heights[1]).toBeGreaterThanOrEqual(7);
  });

  describe('its tools', () => {
    const open = (set?: (host: Host) => void) =>
      Page.open(Host, (host) => {
        host.tools.set(true);
        set?.(host);
      });
    const button = (name: string) =>
      [...document.querySelectorAll<HTMLElement>('.toolbar button')].find(
        (one) => one.textContent!.trim() === name,
      )!;
    const item = (name: string) =>
      [...document.querySelectorAll<HTMLButtonElement>('[bsmenu] button')].find(
        (one) => one.textContent!.trim() === name,
      )!;

    it('shows and hides columns', async () => {
      const page = await open();
      await page.click(button('Columns'));
      // The column without a name is not there.
      expect(
        [...document.querySelectorAll('.menu:popover-open [role=checkbox]')].map((one) =>
          one.textContent!.trim(),
        ),
      ).toEqual(['To', 'Kind', 'Day', 'Note', 'Price']);
      await page.click(item('Note'));
      expect(page.host.noNote()).toBe(true);
      expect(heads()).toEqual(['To', 'Kind', 'Day', 'Price', '']);
      // The menu stays, for the next one.
      await page.click(item('Note'));
      expect(heads()).toEqual(['To', 'Kind', 'Day', 'Note', 'Price', '']);
    });

    it('changes the density', async () => {
      const page = await open();
      await page.click(button('Density'));
      expect(item('Comfortable').ariaChecked).toBe('true');
      await page.click(item('Compact'));
      expect(page.host.density()).toBe('compact');
    });

    it('saves a file', async () => {
      const page = await open();
      const saved: { name: string; blob: Blob }[] = [];
      const create = vi.spyOn(URL, 'createObjectURL');
      const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
        this: HTMLAnchorElement,
      ) {
        saved.push({ name: this.download, blob: create.mock.calls.at(-1)![0] as Blob });
      });
      await page.click(button('Export'));
      page.host.grid().exportCsv({ rows: 'page', filename: 'trips.csv' });
      click.mockRestore();
      create.mockRestore();
      expect(saved.map(({ name }) => name)).toEqual(['export.csv', 'trips.csv']);
      const bytes = new Uint8Array(await saved[0].blob.arrayBuffer());
      // Excel takes it for UTF-8 only with this mark.
      expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
      expect(await saved[0].blob.text()).toBe(page.host.grid().toCsv());
      expect(saved[0].blob.type).toBe('text/csv;charset=utf-8');
    });
  });

  it('writes CSV: all rows, those of the page, or the chosen ones', async () => {
    // Late in the evening, the day must not become the next one.
    TestBed.configureTestingModule({
      providers: [{ provide: BsDateAdapter, useClass: BsDateNativeAdapter }],
    });
    const page = await Page.open(Host, (host) => host.chosen.set([25, 2]));
    const lines = (text: string) => text.split('\r\n');
    const grid = page.host.grid();
    const all = lines(grid.toCsv());
    expect(all).toHaveLength(31);
    expect(all.slice(0, 3)).toEqual([
      'To,Kind,Day,Note,Price,id',
      "City 1,0,2026-12-26,'=1+1,-2,No. 1",
      'City 2,1,,"Note, 1",-1,No. 2',
    ]);
    expect(lines(grid.toCsv({ rows: 'page' }))).toHaveLength(21);
    expect(
      lines(grid.toCsv({ rows: 'selected' }))
        .slice(1)
        .map((line) => line.split(',')[0]),
    ).toEqual(['City 2', 'City 25']);
    page.host.noNote.set(true);
    await page.click('th button');
    await page.click('th button');
    expect(lines(grid.toCsv()).slice(0, 2)).toEqual([
      'To,Kind,Day,Price,id',
      'City 30,1,,27,No. 30',
    ]);
  });

  it.each(['light', 'dark'])('is accessible with everything, %s', async (theme) => {
    document.documentElement.setAttribute('data-bs-theme', theme);
    const page = await Page.open(Host, (host) => {
      host.tools.set(true);
      host.idName.set('Number');
      host.sticky.set(true);
      host.stickyHeader.set(true);
    });
    await userEvent.click(el('.toolbar button'));
    await page.settle();
    await expectAccessible();
    document.documentElement.removeAttribute('data-bs-theme');
  });
});
