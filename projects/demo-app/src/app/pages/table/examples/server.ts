import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { BsColumn, BsDataGrid, BsGridQueryState, BsGridToolbar } from '@whiteink/ngxb/table';

interface Station {
  id: number;
  name: string;
  platforms: number;
}

/** Stands in for a server. It sorts, filters and cuts out the page, and takes its time. */
async function fetchStations(query: BsGridQueryState, fails: boolean) {
  await new Promise((resolve) => setTimeout(resolve, 900));
  if (fails) throw new Error('The server is asleep');
  const name = String(query.filters['name'] ?? '').toLowerCase();
  const found = Array.from({ length: 1420 }, (_, index): Station => {
    const id = index + 1;
    return { id, name: `Station ${id}`, platforms: 1 + ((index * 7) % 12) };
  }).filter((station) => station.name.toLowerCase().includes(name));
  for (const { field, direction } of [...query.sort].reverse()) {
    const sign = direction === 'asc' ? 1 : -1;
    found.sort((a, b) =>
      field === 'platforms' ? sign * (a.platforms - b.platforms) : sign * (a.id - b.id),
    );
  }
  const start = (query.page - 1) * query.pageSize;
  return { rows: found.slice(start, start + query.pageSize), total: found.length };
}

@Component({
  selector: 'app-server-example',
  imports: [BsColumn, BsDataGrid, BsGridToolbar, JsonPipe],
  template: `
    <bs-data-grid
      aria-label="Stations"
      mode="server"
      [data]="rows()"
      [rowId]="byId"
      [total]="total()"
      [loading]="loading()"
      [error]="error()"
      [(pageSize)]="pageSize"
      [pageSizeOptions]="[5, 10, 25]"
      (queryChange)="load($event)"
      (retry)="load(query()!)"
    >
      <ng-container bsColumn="name" header="Station" sortable filterable />
      <ng-container bsColumn="platforms" header="Platforms" type="number" sortable />
      <ng-template bsGridToolbar>
        <label class="d-flex gap-2 align-items-center">
          <input
            name="fails"
            type="checkbox"
            class="check"
            [checked]="fails()"
            (change)="fails.set(!fails())"
          />
          The server fails
        </label>
        <button type="button" class="btn-outline theme-secondary btn-sm" (click)="load(query()!)">
          Load again
        </button>
      </ng-template>
    </bs-data-grid>
    <p class="mt-3 mb-1">The last <code>BsGridQueryState</code>:</p>
    <pre class="mb-0" tabindex="0">{{ query() | json }}</pre>
  `,
})
export class ServerExample {
  protected readonly rows = signal<readonly Station[]>([]);
  protected readonly total = signal(0);
  protected readonly loading = signal(false);
  protected readonly error = signal<unknown>(undefined);
  protected readonly fails = signal(false);
  protected readonly pageSize = signal(5);
  protected readonly query = signal<BsGridQueryState | undefined>(undefined);
  protected readonly byId = (station: Station) => station.id;

  protected async load(query: BsGridQueryState) {
    this.query.set(query);
    this.loading.set(true);
    this.error.set(undefined);
    let result: Awaited<ReturnType<typeof fetchStations>> | undefined;
    let error: unknown;
    try {
      result = await fetchStations(query, this.fails());
    } catch (reason) {
      error = reason;
    }
    // Someone has asked for something else in the meantime.
    if (query !== this.query()) return;
    this.loading.set(false);
    this.error.set(error);
    if (!result) return;
    this.rows.set(result.rows);
    this.total.set(result.total);
  }
}
