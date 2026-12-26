import { Component, signal } from '@angular/core';
import { BsColumn, BsDataGrid, BsGridDensity } from '@whiteink/ngxb/table';

@Component({
  selector: 'app-compact-example',
  imports: [BsColumn, BsDataGrid],
  styles: `
    bs-data-grid {
      max-block-size: 24rem;
    }
  `,
  template: `
    <bs-data-grid
      aria-label="Departures"
      [data]="departures"
      [rowId]="byTrain"
      [(density)]="density"
      [paginate]="false"
      showDensity
      showExport
      stickyHeader
    >
      <ng-container bsColumn="train" header="Train" width="7rem" sticky="start" sortable />
      <ng-container bsColumn="time" header="Time" width="7rem" sortable />
      <ng-container bsColumn="to" header="To" width="10rem" sortable filterable />
      <ng-container bsColumn="platform" header="Platform" type="number" width="9rem" sortable />
      <ng-container bsColumn="late" header="Minutes late" type="number" width="11rem" sortable />
      <ng-container bsColumn="note" header="Note" width="14rem" />
    </bs-data-grid>
  `,
})
export class CompactExample {
  protected readonly density = signal<BsGridDensity>('compact');
  protected readonly departures = Array.from({ length: 40 }, (_, index) => ({
    train: `IR ${100 + index}`,
    time: `${String(6 + Math.floor(index / 3)).padStart(2, '0')}:${index % 3}5`,
    to: ['Isfahan', 'Shiraz', 'Yazd', 'Tabriz'][index % 4],
    platform: 1 + ((index * 5) % 12),
    late: index % 7 ? 0 : 5 + index,
    note: index % 7 ? 'On time' : 'Waits for another train',
  }));
  protected readonly byTrain = (departure: { train: string }) => departure.train;
}
