import { Component } from '@angular/core';
import { BsGrid, BsGridCell, BsGridCellWidget, BsGridRow } from '@whiteink/ngxb/grid';

@Component({
  selector: 'app-basic-example',
  imports: [BsGrid, BsGridCell, BsGridCellWidget, BsGridRow],
  template: `
    <div class="table-responsive">
      <table bsGrid class="align-middle mb-0" aria-label="Trips" rowWrap="nowrap" colWrap="nowrap">
        <thead>
          <tr bsGridRow>
            <th bsGridCell scope="col">To</th>
            <th bsGridCell scope="col">Seats</th>
            <th bsGridCell scope="col">Ticket</th>
          </tr>
        </thead>
        <tbody>
          @for (trip of trips; track trip.to) {
            <tr bsGridRow>
              <th bsGridCell scope="row">{{ trip.to }}</th>
              <td bsGridCell>
                <div bsGridCellWidget widgetType="editable" [focusTarget]="seats">
                  <input
                    [name]="'seats-' + trip.to"
                    #seats
                    class="form-control form-control-sm"
                    style="width: 5rem"
                    [attr.aria-label]="'Seats to ' + trip.to"
                    [value]="trip.seats"
                    (change)="trip.seats = seats.value"
                  />
                </div>
              </td>
              <td bsGridCell>
                <a bsGridCellWidget href="https://example.com">Open</a>
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class BasicExample {
  protected readonly trips = [
    { to: 'Isfahan', seats: '2' },
    { to: 'Yazd', seats: '1' },
    { to: 'Mashhad', seats: '4' },
  ];
}
