import { Component } from '@angular/core';
import { BsScrollShadow } from '@whiteink/ngxb/directives';

@Component({
  selector: 'app-scroll-shadow-example',
  imports: [BsScrollShadow],
  template: `
    <div
      bsScrollShadow
      class="area border rounded"
      tabindex="0"
      role="region"
      aria-label="Departures"
    >
      <table class="table mb-0">
        <thead>
          <tr>
            <th scope="col">Pier</th>
            @for (hour of hours; track hour) {
              <th scope="col">{{ hour }}:00</th>
            }
          </tr>
        </thead>
        <tbody>
          @for (pier of piers; track pier) {
            <tr>
              <th scope="row">{{ pier }}</th>
              @for (hour of hours; track hour) {
                <td>{{ (hour + pier.length) % 3 ? 'free' : 'taken' }}</td>
              }
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: `
    .area {
      block-size: 12rem;
      overflow: auto;
    }
    /* The shadow is behind what has a background of its own. */
    .table {
      --bs-table-bg: transparent;
    }
  `,
})
export class ScrollShadowExample {
  protected readonly hours = Array.from({ length: 14 }, (_, index) => index + 6);
  protected readonly piers = ['North', 'East', 'South', 'West', 'Harbour', 'Island', 'Bridge'];
}
