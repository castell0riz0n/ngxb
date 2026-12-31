import { Component, signal } from '@angular/core';
import { page as browser } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsColumn, BsDataGrid, BsGridDensity, BsRowDetail } from './public-api';

interface Ship {
  id: number;
  name: string;
  port: string;
  tons: number;
}
const PORTS = ['Bandar Abbas', 'Hamburg', 'Rotterdam', 'Shanghai'];
const ships = (length: number): Ship[] =>
  Array.from({ length }, (_, index) => ({
    id: index + 1,
    name: `Ship ${index + 1}`,
    port: PORTS[index % 4],
    tons: ((index * 37) % 900) + 100,
  }));

@Component({
  imports: [BsColumn, BsDataGrid, BsRowDetail],
  template: `
    <h1>Ships</h1>
    <button id="before" class="btn-outline">Before</button>
    <div [dir]="dir()">
      <bs-data-grid
        aria-label="Ships"
        [style.max-block-size.px]="height()"
        stickyHeader
        [virtualRows]="virtual()"
        [paginate]="paginate()"
        [pageSize]="200"
        [data]="data()"
        [rowId]="byId"
        [density]="density()"
        [selectable]="'multiple'"
        [(selection)]="selection"
        [groupBy]="groupBy()"
        [enableHeaderFilters]="filters()"
      >
        <ng-container bsColumn="id" header="Number" type="number" sortable width="8rem" />
        <ng-container bsColumn="name" header="Name" sortable filterable editable />
        <ng-container bsColumn="port" header="Port" filterable />
        <ng-container bsColumn="tons" header="Tons" type="number" aggregate="sum" />
        @if (hasDetail()) {
          <ng-template [bsRowDetail]="data()">Details</ng-template>
        }
      </bs-data-grid>
    </div>
    <button id="after" class="btn-outline">After</button>
  `,
})
class Host {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly height = signal<number | null>(400);
  readonly virtual = signal(true);
  readonly paginate = signal(false);
  readonly density = signal<BsGridDensity>('comfortable');
  readonly data = signal<readonly Ship[]>(ships(5000));
  readonly groupBy = signal<string | null>(null);
  readonly filters = signal(false);
  readonly hasDetail = signal(false);
  readonly selection = signal<readonly unknown[]>([]);
  readonly byId = ({ id }: Ship) => id;
}

const rows = () => [...document.querySelectorAll<HTMLTableRowElement>('tr[data-row]')];
const nameOf = (row: Element) => row.querySelectorAll('td')[2].textContent!.trim();
const row = (id: number) => rows().find((one) => nameOf(one) === `Ship ${id}`);
const scroller = () => el('.scroll');
/** Rows that someone can see. */
const seen = () => {
  const { bottom } = scroller().getBoundingClientRect();
  const top = el('thead').getBoundingClientRect().bottom;
  return rows()
    .filter((one) => {
      const box = one.getBoundingClientRect();
      return box.bottom > top + 1 && box.top < bottom - 1;
    })
    .map((one) => Number(nameOf(one).slice(5)));
};
/** Again until it stays: WebKit shows what has just got the focus a little later. */
const scrollAway = () =>
  vi.waitFor(() => {
    scroller().scrollTop = 60_000;
    expect(seen()[0]).toBeGreaterThan(1000);
  });
/** No hole between the rows that are in view. */
const expectFull = () => {
  const { top, bottom } = scroller().getBoundingClientRect();
  for (const gap of document.querySelectorAll('tr.gap')) {
    const box = gap.getBoundingClientRect();
    expect(box.bottom <= top + 1 || box.top >= bottom - 1).toBe(true);
  }
};

describe('virtualRows of bs-data-grid', () => {
  beforeEach(() => browser.viewport(900, 700));

  it('draws only what is near the view, in the room of all', async () => {
    await Page.open(Host);
    expect(rows().length).toBeLessThan(45);
    const height = row(1)!.getBoundingClientRect().height;
    expect(el('tbody').getBoundingClientRect().height / 5000).toBeCloseTo(height, 1);
    expect(seen()[0]).toBe(1);
    expectFull();
    for (const share of [0.31, 0.5, 0.93, 0.2]) {
      scroller().scrollTop = share * scroller().scrollHeight;
      await vi.waitFor(() => {
        expect(seen()[0] / 5000).toBeCloseTo(share, 1);
        expectFull();
      });
      expect(rows().length).toBeLessThan(45);
    }
    scroller().scrollTop = scroller().scrollHeight;
    await vi.waitFor(() => {
      expect(seen().at(-1)).toBe(5000);
      expectFull();
    });
  });

  it.each(['compact', 'comfortable', 'spacious'] as const)(
    'has rows of one height, %s',
    async (density) => {
      await Page.open(Host, (host) => host.density.set(density));
      const heights = rows().map((one) => Math.round(one.getBoundingClientRect().height));
      expect(new Set(heights).size).toBe(1);
      const body = el('tbody').getBoundingClientRect().height;
      expect(body / 5000 / heights[0]).toBeCloseTo(1, 1);
    },
  );

  it('keeps the columns where they are', async () => {
    const page = await Page.open(Host);
    const widths = () => [...document.querySelectorAll('th')].map((one) => one.offsetWidth);
    const before = widths();
    page.host.data.update((all) =>
      all.map((ship) => (ship.id > 2000 ? { ...ship, name: `Ship ${ship.id}`.repeat(9) } : ship)),
    );
    scroller().scrollTop = scroller().scrollHeight / 2;
    await vi.waitFor(() => expect(document.querySelector('[data-line="2500"]')).not.toBeNull());
    expect(widths()).toEqual(before);
    expect(el('[data-line="2500"]').offsetHeight).toBe(el('[data-line="0"]').offsetHeight);
  });

  it('tells screen readers how many rows there are, and which one this is', async () => {
    const page = await Page.open(Host, (host) => host.filters.set(true));
    // Two rows of the head, and the total.
    expect(el('table').getAttribute('aria-rowcount')).toBe('5003');
    const heads = [...document.querySelectorAll('thead tr')];
    expect(heads.map((one) => one.ariaRowIndex)).toEqual(['1', '2']);
    expect(row(1)!.ariaRowIndex).toBe('3');
    expect(row(5000)!.ariaRowIndex).toBe('5002');
    expect(el('tfoot tr').ariaRowIndex).toBe('5003');
    page.host.virtual.set(false);
    page.host.data.set(ships(3));
    await page.settle();
    expect(el('table').hasAttribute('aria-rowcount')).toBe(false);
    expect(row(1)!.hasAttribute('aria-rowindex')).toBe(false);
  });

  it('goes on with the arrow keys past what was drawn', async () => {
    const page = await Page.open(Host);
    row(1)!.cells[3].focus();
    for (let i = 0; i < 60; i++) await page.press('{ArrowDown}');
    expect(document.activeElement!.closest('tr')).toBe(row(61));
    await vi.waitFor(() => expect(seen()).toContain(61));
    expectFull();
    await page.press('{ArrowUp}');
    expect(document.activeElement!.closest('tr')).toBe(row(60));
  });

  it('jumps by ten, and to both ends', async () => {
    const page = await Page.open(Host);
    row(1)!.cells[3].focus();
    for (let i = 0; i < 5; i++) await page.press('{PageDown}');
    expect(document.activeElement!.closest('tr')).toBe(row(51));
    await page.press('{Control>}{End}{/Control}');
    await page.settle();
    await page.press('{PageUp}');
    await page.settle();
    // From the total, which counts as the last row.
    expect(document.activeElement!.closest('tr')).toBe(row(4990));
    await vi.waitFor(() => {
      expect(seen()).toContain(4990);
      expectFull();
    });
    await page.press('{Control>}{Home}{/Control}');
    await page.press('{PageDown}');
    await page.settle();
    expect(document.activeElement!.closest('tr')).toBe(row(10));
  });

  it('keeps the row with the focus while the view goes elsewhere', async () => {
    const page = await Page.open(Host);
    const cell = row(5)!.cells[3];
    cell.focus();
    await page.settle();
    await scrollAway();
    expect(document.activeElement).toBe(cell);
    await page.press('{ArrowDown}');
    await vi.waitFor(() => expect(seen()).toContain(6));
    expect(document.activeElement).toBe(row(6)!.cells[3]);

    // Tab comes back to it.
    await scrollAway();
    el('#before').focus();
    await page.press('{Tab}');
    // Firefox also stops at what scrolls.
    if (document.activeElement === scroller()) await page.press('{Tab}');
    expect(document.activeElement).toBe(row(6)!.cells[3]);
  });

  it('keeps an open editor and what is written in it', async () => {
    const page = await Page.open(Host);
    await page.click(row(4)!.querySelector<HTMLElement>('.edit')!);
    const field = document.activeElement as HTMLInputElement;
    expect(field.tagName).toBe('INPUT');
    field.value = 'Half writ';
    await scrollAway();
    scroller().scrollTop = 0;
    await vi.waitFor(() => expect(seen()[0]).toBe(1));
    expect(field.isConnected).toBe(true);
    expect(field.value).toBe('Half writ');
  });

  it('chooses all rows, also those that are not drawn', async () => {
    const page = await Page.open(Host);
    await page.click('thead input[type=checkbox]');
    expect(page.host.selection()).toHaveLength(5000);
  });

  it('shows fewer rows after a filter, wherever the view was', async () => {
    const page = await Page.open(Host);
    scroller().scrollTop = scroller().scrollHeight;
    await vi.waitFor(() => expect(seen().at(-1)).toBe(5000));
    page.host.data.set(ships(40));
    await page.settle();
    await vi.waitFor(() => {
      expect(seen().at(-1)).toBe(40);
      expectFull();
    });
    page.host.data.set([]);
    await page.settle();
    expect(rows()).toHaveLength(0);
    expect(document.querySelector('tr.gap')).toBeNull();
    page.host.data.set(ships(1));
    await page.settle();
    expect(seen()).toEqual([1]);
  });

  it('draws the page that is open', async () => {
    const page = await Page.open(Host, (host) => host.paginate.set(true));
    expect(el('table').getAttribute('aria-rowcount')).toBe('202');
    await page.click(
      [...document.querySelectorAll<HTMLElement>('.page-link')].find((one) =>
        /^\s*2\s*$/.test(one.textContent!),
      )!,
    );
    expect(row(201)!.dataset['line']).toBe('0');
    expect(row(400)).toBeDefined();
    expect(rows().length).toBeLessThan(45);
  });

  it('draws groups, and closes one', async () => {
    const page = await Page.open(Host, (host) => host.groupBy.set('port'));
    const heads = () => [...document.querySelectorAll<HTMLElement>('tr.group')];
    expect(el('table').getAttribute('aria-rowcount')).toBe('5006');
    expect(heads()).toHaveLength(1);
    expect(heads()[0].offsetHeight).toBe(rows()[0].offsetHeight);
    scroller().scrollTop = scroller().scrollHeight / 4 + 60;
    await vi.waitFor(() => expect(heads().at(-1)!.textContent).toContain('Hamburg'));
    await page.settle();
    const fold = heads().at(-1)!.querySelector<HTMLElement>('.fold')!;
    fold.focus();
    await page.press('{Enter}');
    await page.settle();
    expect(document.activeElement!.closest('tr')!.textContent).toContain('Hamburg');
    expect(document.activeElement!.getAttribute('aria-expanded')).toBe('false');
    await vi.waitFor(expectFull);
  });

  it('follows a page that scrolls in place of the grid', async () => {
    const page = await Page.open(Host, (host) => host.height.set(null));
    await page.settle();
    expect(rows().length).toBeLessThan(60);
    window.scrollTo(0, 50_000);
    await vi.waitFor(() => {
      const boxes = [...document.querySelectorAll('tr.gap')].map((g) => g.getBoundingClientRect());
      expect(boxes.every(({ top, bottom }) => bottom <= 1 || top >= innerHeight - 1)).toBe(true);
    });
    expect(rows().length).toBeLessThan(60);
    window.scrollTo(0, 0);
  });

  it('draws everything to be printed', async () => {
    const page = await Page.open(Host, (host) => host.data.set(ships(300)));
    dispatchEvent(new Event('beforeprint'));
    expect(rows()).toHaveLength(300);
    expect(document.querySelector('tr.gap')).toBeNull();
    dispatchEvent(new Event('afterprint'));
    await page.settle();
    expect(rows().length).toBeLessThan(45);
  });

  it('has no details, and says so', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await Page.open(Host, (host) => host.hasDetail.set(true));
    expect(document.querySelector('.toggle')).toBeNull();
    expect(warn.mock.calls.flat().join()).toContain('bsRowDetail');
    warn.mockRestore();
  });

  it.each(['ltr', 'rtl'] as const)('fits a phone and is accessible, %s', async (dir) => {
    await browser.viewport(360, 700);
    const page = await Page.open(Host, (host) => {
      host.dir.set(dir);
      host.data.set(ships(400));
      host.filters.set(true);
    });
    for (const head of document.querySelectorAll('th')) {
      expect(head.offsetWidth).toBeGreaterThanOrEqual(90);
    }
    for (const filter of document.querySelectorAll('bs-grid-filter')) {
      const cell = filter.closest('td')!.getBoundingClientRect();
      const box = filter.getBoundingClientRect();
      expect(box.left >= cell.left && box.right <= cell.right).toBe(true);
    }
    expect(el('bs-data-grid').offsetWidth).toBeLessThanOrEqual(360);
    scroller().scrollTop = 6000;
    await page.settle();
    await expectAccessible();
  });
});
