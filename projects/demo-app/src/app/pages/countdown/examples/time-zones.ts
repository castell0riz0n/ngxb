import { Component } from '@angular/core';
import { BsCountdown } from '@whiteink/ngxb/countdown';

@Component({
  selector: 'app-time-zones-example',
  imports: [BsCountdown],
  template: `
    <table class="table mb-0">
      <thead>
        <tr>
          <th scope="col">New year {{ year }}</th>
          <th scope="col">Still</th>
        </tr>
      </thead>
      <tbody>
        @for (place of places; track place.name) {
          <tr>
            <th scope="row" class="fw-normal">
              {{ place.name }}<br /><code>{{ place.text }}</code>
            </th>
            <td>
              <bs-countdown
                [attr.aria-label]="place.name"
                [until]="place.text"
                [timezone]="place.zone"
              />
            </td>
          </tr>
        }
      </tbody>
    </table>
  `,
})
export class TimeZonesExample {
  protected readonly year = new Date().getUTCFullYear() + 1;
  private readonly start = `${this.year}-01-01T00:00:00`;

  protected readonly places = [
    { name: 'In UTC', text: `${this.start}Z` },
    { name: 'With +03:30', text: `${this.start}+03:30` },
    { name: 'With -05:00', text: `${this.start}-05:00` },
    { name: 'In Europe/Berlin', text: this.start, zone: 'Europe/Berlin' },
    { name: 'In Asia/Tehran', text: this.start, zone: 'Asia/Tehran' },
    { name: 'Where you are', text: this.start },
  ];
}
