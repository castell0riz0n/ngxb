import { Component } from '@angular/core';
import { BsCell, BsColumn, BsDataGrid } from '@whiteink/ngxb/table';

const CITIES = ['Isfahan', 'Shiraz', 'Yazd', 'Tabriz', 'Kerman', 'Rasht', 'Mashhad'];

@Component({
  selector: 'app-basic-example',
  imports: [BsCell, BsColumn, BsDataGrid],
  template: `
    <bs-data-grid aria-label="Trips" [data]="trips" [rowId]="byId" showSearch>
      <ng-container bsColumn="to" header="To" sortable filterable>
        <ng-template [bsCell]="trips" let-trip>
          <strong>{{ trip.to }}</strong>&ngsp;<span class="fg-secondary">{{ trip.train }}</span>
        </ng-template>
      </ng-container>
      <ng-container bsColumn="day" header="Day" type="date" sortable filterable />
      <ng-container
        bsColumn="seat"
        header="Class"
        type="select"
        [filterOptions]="seats"
        sortable
        filterable
      />
      <ng-container bsColumn="direct" header="Direct" type="boolean" filterable />
      <ng-container bsColumn="price" header="Price in €" type="number" sortable filterable />
    </bs-data-grid>
  `,
})
export class BasicExample {
  protected readonly seats = [
    { value: 1, label: 'First' },
    { value: 2, label: 'Second' },
  ];
  protected readonly trips = Array.from({ length: 84 }, (_, index) => ({
    id: index,
    to: CITIES[index % 7],
    train: `IR ${100 + ((index * 37) % 400)}`,
    day: `2026-12-${String(1 + ((index * 11) % 28)).padStart(2, '0')}`,
    seat: 1 + (index % 2),
    direct: index % 3 !== 0,
    price: 18 + ((index * 23) % 90),
  }));
  protected readonly byId = (trip: { id: number }) => trip.id;
}
