---
name: ngxb-grid
description: The data grid of @whiteink/ngxb (bs-data-grid in @whiteink/ngxb/table), with sorting, filters in the head, pages, rows from a server, selection, details, cells of your own and CSV. Use it for any table that people sort, filter or page through.
---

# The data grid

`<bs-data-grid>` with `[bsColumn]` is in `@whiteink/ngxb/table`. It needs `@angular/aria` and `@angular/cdk`. The entry point `@whiteink/ngxb/grid` is something else: directives that give a table of your own the arrow keys.

```html
<bs-data-grid aria-label="Trains" [data]="trains()" [rowId]="byId">
  <ng-container bsColumn="to" header="To" sortable filterable />
  <ng-container bsColumn="price" header="Price" type="number" sortable filterable />
  <ng-container bsColumn="day" header="Day" type="date" sortable filterable />
</bs-data-grid>
```

```ts
import { BsColumn, BsDataGrid } from '@whiteink/ngxb/table';
```

- `bsColumn` is the name of the field. `[value]` gives another value of the row, for sorting and filters too.
- `type` is `text`, `number`, `date`, `boolean`, `select` or `multiselect`. It decides the filter and how the cell looks. The last two need `[filterOptions]`.
- Set `rowId` whenever rows can be chosen or opened, or come from a server.
- `mode="client"`, the default, does all the work in the browser with every row in `data`.

## Rows from a server

```html
<bs-data-grid
  aria-label="Stations"
  mode="server"
  [data]="rows()"
  [total]="total()"
  [loading]="loading()"
  [error]="error()"
  [rowId]="byId"
  (queryChange)="load($event)"
  (retry)="load(lastQuery()!)"
>
  <ng-container bsColumn="name" header="Station" sortable filterable />
</bs-data-grid>
```

`data` holds the rows of one page and `total` counts all of them. `(queryChange)` gives a `BsGridQueryState` and also asks for the first page, so do not load anything yourself at the start. Ignore an answer that is no longer the last one asked for. The example `server` of `table` does all of it.

## Sort, filter, page

- Shift adds a column to the order; `multiSort` turns that off.
- `[(sort)]`, `[(filters)]`, `[(globalSearch)]`, `[(page)]` and `[(pageSize)]` read and set them. `showSearch` adds a search field over the table. A change of a filter goes back to page 1.
- `[enableHeaderFilters]="false"` hides the filters in the head, `[enableSorting]="false"` stops sorting.

## Thousands of rows

`virtualRows` draws only the rows near the view. Give the grid a height, or let the page scroll. It works on what the page shows, so use `[paginate]="false"` for all rows at once, or a large `pageSize`.

```html
<bs-data-grid aria-label="Containers" virtualRows stickyHeader showSearch [paginate]="false" [data]="containers()" [rowId]="byId">
  <ng-container bsColumn="id" header="Container" sortable width="9rem" />
  <ng-container bsColumn="ship" header="Ship" sortable filterable />
</bs-data-grid>
```

- Every row has the same height and one line of text; what is longer is cut. For something higher in a cell, such as a picture or a field, set `--ngxb-data-grid-row-height` on the grid.
- The columns share the width evenly. Give a `width` to those that need less or more.
- `bsRowDetail` does nothing with it.
- The search of the browser finds only the rows that are drawn: turn on `showSearch`. Printing draws all rows.
- With `mode="server"`, it draws the page that the server sent. It does not load rows while someone scrolls.

## Cells of your own

Give the rows to the template for the type of the variable:

```html
<ng-container bsColumn="paid" header="Status" sortable>
  <ng-template [bsCell]="bookings()" let-booking>{{ booking.paid ? 'Paid' : 'Open' }}</ng-template>
</ng-container>
<ng-container bsColumn="actions" header="Actions" interactive>
  <ng-template [bsCell]="bookings()" let-booking>
    <button type="button" class="btn-text theme-danger btn-sm" (click)="cancel(booking.id)">Cancel</button>
  </ng-template>
</ng-container>
```

`interactive` is for cells with buttons or links: Enter goes into the cell, Escape comes back. Other templates are `bsEditCell`, `bsHeaderCell`, `bsFilterCell`, `bsGroupHeader`, `bsGridToolbar`, `bsGridEmpty`, `bsGridLoading`, `bsGridError` and `bsRowDetail`, which adds a button that opens a row.

## Choose rows, and the look

- `selectable="multiple"` or `"single"` with `[(selection)]`: a list of row ids. It stays when the page changes.
- `sticky="start"` or `"end"` on a column and `stickyHeader` on the grid keep them in view. For the head, the grid needs a height.
- `showColumns`, `showDensity` and `showExport` add tools over the table. `exportCsv()` saves the rows; in server mode only those that are loaded.
- `align="center"` on a column, and `[(width)]`.

## Edit the cells

```html
<bs-data-grid aria-label="Stock" [data]="items()" [rowId]="byId" (cellEdit)="save($event)">
  <ng-container bsColumn="pieces" header="Pieces" type="number" editable />
</bs-data-grid>
```

- `editable` on a column, or `[editable]="isOpen"` with a function of the row. A click, Enter or F2 opens a field for the `type`: text, number, date, or a choice from `[filterOptions]`. Enter writes, Escape cancels. Leaving the field does neither.
- The grid never changes `data`. `(cellEdit)` gives `{ row, field, value, previous, revert }`: save it, then put a **new object** for the row into `data`. Until then only the cell shows the new value, and sorting and totals use the old one. Call `revert()` when the server refuses, and say why. Check the value there, too: the grid takes whatever fits the type.
- Always set `rowId`. Without it, the edited row is another row, and the keyboard loses its place.
- `<ng-template [bsEditCell]="items()" let-item let-commit="commit" let-cancel="cancel">` is for a field of your own. It calls `commit(value)` or `cancel()`.
- The cell is a button, so a `bsCell` of an editable column must not have buttons or links. In it, show `let-value="value"` and not the field of the row, or the new value is not seen while it is saved.

## Groups

`[(groupBy)]="field"` puts the rows with the same value in that field under one head, with the totals of every column that has an `aggregate`. `null` takes the groups away. The grid has no control for it: put buttons or a select into `bsGridToolbar`.

- One level, and only in client mode, because it needs all rows.
- `<ng-template [bsGroupHeader]="rows()" let-value let-text="text" let-rows="rows">` draws the head. It is inside a button, so no buttons or links in it.
- `collapseAll()` and `expandAll()` are methods of the grid: get it with `viewChild(BsDataGrid)`. A closed group counts as one line of the page.
- With `[(view)]`, set `groupBy` there and do not bind it beside it.

## Totals, widths, order and a view to keep

- `aggregate="sum"` on a column (`sum`, `avg`, `min`, `max`, `count` or a function of the rows) puts a total under it, for all rows that pass the filters and not only for the page. `<ng-template bsFooterCell let-total>` draws it. In server mode the grid does not know all rows: give it `[totals]="{ price: 1234 }"`.
- `resizable` lets people change widths with the pointer, `reorderable` lets them move columns. Both are also in the menu of a head (right click, long press, Shift+F10), which is the way for the keyboard. `[resizable]="false"` and `minWidth` on a column are for one that must not change.
- `[(view)]` is all that people set up, in one object that is safe to keep as JSON, also with columns that come later in an `@if`: `sort`, `filters`, `pageSize`, `density`, `hidden`, `widths`, `order`, `groupBy`. Set it again to bring everything back. The grid keeps nothing by itself. It also tells how it is at the start, on a server too, where there is no `localStorage`. Do not bind `sort` or `filters` beside it.

## Style it

Take the first that is enough. Never write CSS for `td` or `tr` of the grid: its insides are not part of the interface.

1. CSS variables, on the grid or on any element around it: `--ngxb-data-grid-bg`, `-color`, `-border-color`, `-cell-padding-x`, `-cell-padding-y`, `-font-size`, `-header-bg`, `-header-color`, `-header-font-size`, `-header-font-weight`, `-footer-bg`, `-group-bg`, `-edit-color`, `-row-stripe-bg`, `-row-hover-bg`, `-row-selected-bg`, `-row-height` (with `virtualRows`), `-radius`, `-shadow`. Stripes and the colour under the mouse are there as soon as they have a value.
2. `appearance`: `elevated` is a card, `minimal` has no lines between rows, `unstyled` has nothing of Bootstrap's table.
3. Classes: `tableClass`, `headerClass`, `footerClass`, `toolbarClass` and `rowClass` on the grid, `headerClass` and `cellClass` on a column. `rowClass` and `cellClass` also take a function. The classes must come from Bootstrap or a global stylesheet, not from the styles of your component.
4. Templates, as above.

```ts
import { provideBsConfig } from '@whiteink/ngxb';
import '@whiteink/ngxb/table';

interface Booking {
  late: boolean;
}

/** `[rowClass]="late"` */
export const late = (booking: Booking) => (booking.late ? 'theme-danger' : '');
/** `[cellClass]="owed"` */
export const owed = (_: Booking, value: unknown) => (Number(value) < 0 ? 'fg-danger' : '');

/** For all grids of the app. */
export const looks = provideBsConfig({ grid: { appearance: 'elevated', headerClass: 'text-nowrap' } });
```

A colour must not be the only thing that says something: write it in a cell, too.

## Other languages

- `labels` for other languages are in `provideBsConfig({ grid: { labels: { … } } })`.
