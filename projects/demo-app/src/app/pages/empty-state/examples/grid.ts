import { Component, signal } from '@angular/core';
import { BsEmptyState } from '@whiteink/ngxb/empty-state';
import { BsColumn, BsDataGrid, BsGridEmpty } from '@whiteink/ngxb/table';

interface Trip {
  city: string;
  nights: number;
}

@Component({
  selector: 'app-empty-state-grid-example',
  imports: [BsColumn, BsDataGrid, BsEmptyState, BsGridEmpty],
  template: `
    <bs-data-grid aria-label="Trips" [data]="trips()">
      <ng-container bsColumn="city" header="City" />
      <ng-container bsColumn="nights" header="Nights" type="number" />
      <ng-template bsGridEmpty>
        <bs-empty-state title="No trips yet" description="Add one to fill the table.">
          <button
            bsEmptyActions
            type="button"
            class="btn-solid theme-primary"
            (click)="trips.set([{ city: 'Shiraz', nights: 3 }])"
          >
            Add a trip
          </button>
        </bs-empty-state>
      </ng-template>
    </bs-data-grid>
  `,
})
export class GridExample {
  protected readonly trips = signal<Trip[]>([]);
}
