import { Component, computed, signal } from '@angular/core';
import {
  BsFilterBuilder,
  BsFilterField,
  BsFilterGroup,
  bsFilterPredicate,
} from '@whiteink/ngxb/filter-builder';
import { BsColumn, BsDataGrid } from '@whiteink/ngxb/table';

@Component({
  selector: 'app-basic-example',
  imports: [BsColumn, BsDataGrid, BsFilterBuilder],
  template: `
    <bs-filter-builder aria-label="Filter the ships" [fields]="fields" [(value)]="filter" />
    <bs-data-grid
      class="mt-4"
      aria-label="Ships"
      [data]="found()"
      [showSearch]="false"
      [enableHeaderFilters]="false"
    >
      <ng-container bsColumn="name" header="Ship" sortable />
      <ng-container bsColumn="port" header="Port" sortable />
      <ng-container bsColumn="tons" header="Tons" type="number" sortable />
      <ng-container bsColumn="arrives" header="Arrives" type="date" sortable />
    </bs-data-grid>
  `,
})
export class BasicExample {
  private readonly ships = [
    { name: 'Aurora', port: 'Hamburg', tons: 4200, arrives: '2026-12-04' },
    { name: 'Calypso', port: 'Rotterdam', tons: 9100, arrives: '2026-12-09' },
    { name: 'Dorado', port: 'Hamburg', tons: 7300, arrives: '2026-12-21' },
    { name: 'Estrella', port: 'Bandar Abbas', tons: 5600, arrives: null },
    { name: 'Fram', port: 'Rotterdam', tons: 3800, arrives: '2026-12-28' },
  ];
  private readonly ports = [...new Set(this.ships.map(({ port }) => port))];

  protected readonly fields: BsFilterField[] = [
    { name: 'name', label: 'Ship', type: 'text' },
    {
      name: 'port',
      label: 'Port',
      type: 'select',
      options: this.ports.map((port) => ({ value: port, label: port })),
    },
    { name: 'tons', label: 'Tons', type: 'number' },
    { name: 'arrives', label: 'Arrives', type: 'date' },
  ];
  protected readonly filter = signal<BsFilterGroup>({
    logic: 'and',
    rules: [
      { field: 'tons', op: 'gt', value: 4000 },
      {
        logic: 'or',
        rules: [
          { field: 'port', op: 'eq', value: 'Hamburg' },
          { field: 'arrives', op: 'empty' },
        ],
      },
    ],
  });
  protected readonly found = computed(() =>
    this.ships.filter(bsFilterPredicate(this.filter(), this.fields)),
  );
}
