import { Component, computed, inject, signal } from '@angular/core';
import { BsDateTimeService } from '@whiteink/ngxb/datetime';

@Component({
  selector: 'app-calendars-example',
  template: `
    <label class="form-label" for="calendars-day">Day</label>
    <input
      class="form-control mb-3"
      type="date"
      id="calendars-day"
      [value]="day()"
      (input)="day.set($any($event.target).value)"
    />
    <table class="table mb-0">
      <thead>
        <tr>
          <th scope="col">Calendar</th>
          <th scope="col">convertCalendar</th>
          <th scope="col">format</th>
        </tr>
      </thead>
      <tbody>
        @for (row of rows(); track row.calendar) {
          <tr>
            <td>{{ row.calendar }}</td>
            <td>{{ row.date.year }}, {{ row.date.month }}, {{ row.date.day }}</td>
            <td>
              <bdi>{{ row.text }}</bdi>
            </td>
          </tr>
        }
      </tbody>
    </table>
  `,
})
export class CalendarsExample {
  private readonly dates = inject(BsDateTimeService);
  protected readonly day = signal('2026-12-27');
  protected readonly rows = computed(() => {
    const day = this.day();
    if (!this.dates.isValid(day)) return [];
    return (
      [
        ['gregorian', 'en'],
        ['persian', 'fa'],
        ['islamic-civil', 'ar-EG'],
        ['islamic-umalqura', 'ar-SA'],
        ['hebrew', 'he'],
      ] as const
    ).map(([calendar, locale]) => ({
      calendar,
      date: this.dates.convertCalendar(day, calendar),
      text: this.dates.format(day, { calendar, locale, dateStyle: 'full' }),
    }));
  });
}
