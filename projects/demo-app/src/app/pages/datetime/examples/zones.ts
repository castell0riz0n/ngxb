import { Component, computed, inject, signal } from '@angular/core';
import { BsDateTimeService } from '@whiteink/ngxb/datetime';

@Component({
  selector: 'app-zones-example',
  template: `
    <div class="d-flex flex-wrap gap-3 mb-3">
      <div>
        <label class="form-label" for="zones-text">The meeting is at</label>
        <input
          class="form-control"
          type="datetime-local"
          id="zones-text"
          [value]="text()"
          (input)="text.set($any($event.target).value)"
        />
      </div>
      <div>
        <label class="form-label" for="zones-zone">on the clocks in</label>
        <select class="form-control" id="zones-zone" (change)="zone.set($any($event.target).value)">
          @for (name of names; track name) {
            <option [value]="name" [selected]="name === zone()">{{ name }}</option>
          }
        </select>
      </div>
    </div>
    @if (moment(); as moment) {
      <table class="table mb-0">
        <tbody>
          @for (name of shown; track name) {
            <tr>
              <th scope="row">{{ name }}</th>
              <td>{{ dates.format(moment, { timeZone: name }) }}</td>
              <td>
                <code>{{ dates.toLocalIso(moment, name) }}</code>
              </td>
            </tr>
          }
        </tbody>
      </table>
    } @else {
      <p class="mb-0">Choose a date and a time.</p>
    }
  `,
})
export class ZonesExample {
  protected readonly dates = inject(BsDateTimeService);
  protected readonly names = this.dates.listSupportedTimeZones();
  protected readonly shown = ['UTC', 'Europe/Berlin', 'Asia/Tehran', 'America/New_York'];
  protected readonly text = signal('2026-12-27T10:00');
  protected readonly zone = signal('Europe/Berlin');
  protected readonly moment = computed(() =>
    this.dates.isValid(this.text()) ? this.dates.fromTimezoneToUtc(this.text(), this.zone()) : null,
  );
}
