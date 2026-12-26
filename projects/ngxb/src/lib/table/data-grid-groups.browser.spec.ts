import { Component, signal } from '@angular/core';
import { userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { Page } from '../../../testing/dom';
import { BsColumn, BsDataGrid, BsFooterCell, BsGridViewState, BsGroupHeader } from './public-api';

interface Crate {
  id: number;
  what: string;
  ship: string | null;
  weight: number;
}

@Component({
  imports: [BsColumn, BsDataGrid, BsFooterCell, BsGroupHeader],
  template: `
    <h1>Cargo</h1>
    <div [dir]="dir()">
      <bs-data-grid
        #grid="bsDataGrid"
        aria-label="Cargo"
        selectable="multiple"
        [data]="data()"
        [rowId]="byId"
        [mode]="mode()"
        [pageSize]="3"
        [(groupBy)]="groupBy"
        [(view)]="view"
      >
        <ng-container bsColumn="what" header="What" sortable [aggregate]="counted()" />
        <ng-container bsColumn="ship" header="Ship" sortable />
        <ng-container bsColumn="weight" header="Weight" type="number" sortable aggregate="sum">
          <ng-template bsFooterCell let-total>{{ total }} t</ng-template>
        </ng-container>
        @if (hasSlot()) {
          <ng-template [bsGroupHeader]="data()" let-text="text" let-rows="rows">
            {{ text }} brings {{ rows[0].what }} and {{ rows.length - 1 }} more
          </ng-template>
        }
      </bs-data-grid>
    </div>
    <button type="button" id="all" (click)="grid.collapseAll()">Close all</button>
    <button type="button" id="none" (click)="grid.expandAll()">Open all</button>
  `,
})
class Host {
  readonly data = signal<Crate[]>([
    { id: 1, what: 'Oak', ship: 'Marit', weight: 20 },
    { id: 2, what: 'Pine', ship: 'Aurora', weight: 5 },
    { id: 3, what: 'Birch', ship: 'Marit', weight: 10 },
    { id: 4, what: 'Ash', ship: null, weight: 1 },
    { id: 5, what: 'Elm', ship: 'Aurora', weight: 7 },
  ]);
  readonly mode = signal<'client' | 'server'>('client');
  readonly groupBy = signal<string | null>('ship');
  readonly hasSlot = signal(false);
  readonly counted = signal<'count' | null>(null);
  readonly view = signal<Partial<BsGridViewState> | undefined>(undefined);
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly byId = (crate: Crate) => crate.id;
}

const textOf = (element: Element) => element.textContent!.replace(/\s+/g, ' ').trim();
/** Each row of the body, its cells with text next to each other. */
const body = () =>
  [...document.querySelectorAll<HTMLTableRowElement>('tbody tr')].map((row) =>
    [...row.cells].map(textOf).filter(Boolean).join(' | '),
  );
const folds = () => [...document.querySelectorAll<HTMLButtonElement>('.fold')];

describe('groups of bs-data-grid', () => {
  it.each(['ltr', 'rtl'] as const)('stand under a head with their totals, %s', async (dir) => {
    const page = await Page.open(Host, (host) => host.dir.set(dir));
    expect(body()).toEqual([
      'Ship: Aurora (2) | 12 t',
      'Pine | Aurora | 5',
      'Elm | Aurora | 7',
      'Ship: Marit (2) | 30 t',
      'Oak | Marit | 20',
    ]);
    await expectAccessible();
    // The rest is on the next page, under the same head.
    await page.click('[aria-label="Next page"], .page-item:nth-last-child(2) :is(a, button)');
    expect(body()).toEqual([
      'Ship: Marit (2) | 30 t',
      'Birch | Marit | 10',
      'Ship: None (1) | 1 t',
      'Ash | 1',
    ]);
    page.host.groupBy.set(null);
    await page.settle();
    expect(folds()).toEqual([]);
  });

  it('close and open with the keyboard, and make room for other rows', async () => {
    const page = await Page.open(Host);
    folds()[0].focus();
    await page.press('{Enter}');
    expect(folds()[0].getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(folds()[0]);
    expect(body()).toEqual([
      'Ship: Aurora (2) | 12 t',
      'Ship: Marit (2) | 30 t',
      'Oak | Marit | 20',
      'Birch | Marit | 10',
    ]);
    await page.press('{ArrowDown}');
    expect(document.activeElement).toBe(folds()[1]);
    await page.click('#all');
    expect(body()).toEqual([
      'Ship: Aurora (2) | 12 t',
      'Ship: Marit (2) | 30 t',
      'Ship: None (1) | 1 t',
    ]);
    expect(document.querySelector('.state')).toBeNull();
    await expectAccessible();
    await page.click('#none');
    expect(body()).toHaveLength(5);
  });

  it('are sorted inside, and turn round with their own column', async () => {
    const page = await Page.open(Host);
    await userEvent.click(document.querySelectorAll('.sort')[2]);
    await page.settle();
    expect(
      body()
        .slice(0, 5)
        .map((row) => row.split(' | ')[0]),
    ).toEqual(['Ship: Aurora (2)', 'Pine', 'Elm', 'Ship: Marit (2)', 'Birch']);
    page.host.view.update((view) => ({ ...view, sort: [{ field: 'ship', direction: 'desc' }] }));
    await page.settle();
    expect(body()[0]).toBe('Ship: Marit (2) | 30 t');
  });

  it('are a part of the view', async () => {
    const page = await Page.open(Host);
    expect(page.host.view()!.groupBy).toBe('ship');
    page.host.view.update((view) => ({ ...view, groupBy: null }));
    await page.settle();
    expect(page.host.groupBy()).toBeNull();
    expect(folds()).toEqual([]);
  });

  it('take a head of the app', async () => {
    await Page.open(Host, (host) => host.hasSlot.set(true));
    expect(body()[0]).toBe('Aurora brings Pine and 1 more | 12 t');
  });

  it('need all rows, which the grid does not have from a server', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await Page.open(Host, (host) => host.mode.set('server'));
    expect(folds()).toEqual([]);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('groupBy'));
    warn.mockRestore();
  });

  it('stay where someone sees them when they close, also from their second page', async () => {
    const page = await Page.open(Host);
    await page.click('[aria-label="Next page"], .page-item:nth-last-child(2) :is(a, button)');
    folds()[0].focus();
    await page.press('{Enter}');
    expect(body()).toEqual([
      'Ship: Aurora (2) | 12 t',
      'Pine | Aurora | 5',
      'Elm | Aurora | 7',
      'Ship: Marit (2) | 30 t',
    ]);
    expect(document.activeElement).toBe(folds()[1]);
    await page.press('{Enter}');
    expect(document.activeElement).toBe(folds()[1]);
    expect(body()).toHaveLength(5);
  });

  it('begin on the first page', async () => {
    const page = await Page.open(Host);
    await page.click('[aria-label="Next page"], .page-item:nth-last-child(2) :is(a, button)');
    page.host.groupBy.set('what');
    await page.settle();
    expect(body()[0]).toBe('What: Ash (1) | 1 t');
  });

  it('tell the total of the first column, too', async () => {
    await Page.open(Host, (host) => host.counted.set('count'));
    expect(body()[0]).toBe('Ship: Aurora (2) 2 | 12 t');
    await expectAccessible();
  });
});
