import { Component, computed, inject, signal } from '@angular/core';
import { BsDateTimeService } from '@whiteink/ngxb/datetime';
import { BS_IRAN_SOLAR_HOLIDAYS, bsIranSolarHolidayDates } from '@whiteink/ngxb/persian-data';

@Component({
  selector: 'app-holidays-example',
  template: `
    <div class="d-flex gap-2 align-items-center mb-3">
      <button type="button" class="btn-outline theme-secondary" (click)="year.set(year() - 1)">
        Year before
      </button>
      <span aria-live="polite">{{ year() }}</span>
      <button type="button" class="btn-outline theme-secondary" (click)="year.set(year() + 1)">
        Year after
      </button>
    </div>
    <table class="table mb-0">
      <thead>
        <tr>
          <th scope="col">Holiday</th>
          <th scope="col">Date</th>
        </tr>
      </thead>
      <tbody>
        @for (one of days(); track one.date) {
          <tr>
            <td>
              <bdi lang="fa">{{ one.name }}</bdi>
            </td>
            <td>{{ one.shown }}</td>
          </tr>
        }
      </tbody>
    </table>
  `,
})
export class HolidaysExample {
  private readonly dates = inject(BsDateTimeService);
  protected readonly year = signal(1405);
  protected readonly days = computed(() =>
    bsIranSolarHolidayDates(this.year()).map((date, i) => ({
      date,
      name: BS_IRAN_SOLAR_HOLIDAYS[i].name,
      shown: this.dates.format(date, { dateStyle: 'full', locale: 'en-GB', useUtc: true }),
    })),
  );
}
