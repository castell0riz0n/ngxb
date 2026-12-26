import { Component, signal } from '@angular/core';
import {
  BsColumn,
  BsDataGrid,
  BsFooterCell,
  BsGridToolbar,
  BsGridViewState,
} from '@whiteink/ngxb/table';

interface Order {
  id: number;
  item: string;
  day: string;
  pieces: number;
  price: number;
}

const ITEMS = ['Rope', 'Lamp', 'Anchor', 'Compass', 'Bell', 'Flag', 'Bucket'];
const KEY = 'ngxb-example-view';
const FIRST: BsGridViewState = {
  sort: [],
  filters: {},
  pageSize: 5,
  density: 'comfortable',
  hidden: [],
  widths: { item: '11rem' },
  order: [],
  groupBy: null,
};

@Component({
  selector: 'app-columns-example',
  imports: [BsColumn, BsDataGrid, BsFooterCell, BsGridToolbar],
  template: `
    <bs-data-grid
      aria-label="Orders"
      resizable
      reorderable
      showColumns
      showDensity
      [data]="orders"
      [rowId]="byId"
      [pageSize]="5"
      [pageSizeOptions]="[5, 10, 30]"
      [view]="view()"
      (viewChange)="keep($event)"
    >
      <ng-container bsColumn="item" header="Item" width="11rem" sortable filterable />
      <ng-container bsColumn="day" header="Day" type="date" sortable />
      <ng-container
        bsColumn="pieces"
        header="Pieces"
        type="number"
        sortable
        filterable
        aggregate="sum"
      />
      <ng-container bsColumn="price" header="Price in €" type="number" sortable [aggregate]="worth">
        <ng-template bsFooterCell let-total>{{ total.toFixed(2) }} for all pieces</ng-template>
      </ng-container>
      <ng-template bsGridToolbar>
        <button type="button" class="btn-outline theme-secondary btn-sm" (click)="reset()">
          As at first
        </button>
      </ng-template>
    </bs-data-grid>
  `,
})
export class ColumnsExample {
  protected readonly orders: Order[] = Array.from({ length: 30 }, (_, index) => ({
    id: index,
    item: ITEMS[index % 7],
    day: `2026-12-${String(1 + ((index * 11) % 28)).padStart(2, '0')}`,
    pieces: 1 + ((index * 5) % 12),
    price: 4.5 + ((index * 17) % 60),
  }));
  protected readonly byId = (order: Order) => order.id;
  /** What a total is can also be a function of the rows that pass the filters. */
  protected readonly worth = (orders: readonly Order[]) =>
    orders.reduce((sum, { pieces, price }) => sum + pieces * price, 0);

  protected readonly view = signal(this.read());

  protected keep(view: Partial<BsGridViewState> | undefined): void {
    this.view.set(view);
    // Your app may also send it to a server. When the page is drawn on one, there is no storage.
    if (typeof localStorage !== 'undefined') localStorage.setItem(KEY, JSON.stringify(view));
  }

  protected reset(): void {
    this.view.set(FIRST);
  }

  private read(): Partial<BsGridViewState> | undefined {
    const text = typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY);
    return text ? JSON.parse(text) : undefined;
  }
}
