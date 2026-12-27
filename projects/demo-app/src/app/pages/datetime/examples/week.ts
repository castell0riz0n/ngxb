import { Component, computed, inject, signal } from '@angular/core';
import { BsCalendarName, BsDateTimeService } from '@whiteink/ngxb/datetime';

@Component({
  selector: 'app-week-example',
  template: `
    <div class="d-flex flex-wrap gap-3 mb-3">
      <div>
        <label class="form-label" for="week-day">Day</label>
        <input
          class="form-control"
          type="date"
          id="week-day"
          [value]="day()"
          (input)="day.set($any($event.target).value)"
        />
      </div>
      <div>
        <label class="form-label" for="week-calendar">Calendar</label>
        <select
          class="form-control"
          id="week-calendar"
          (change)="calendar.set($any($event.target).value)"
        >
          @for (name of calendars; track name) {
            <option>{{ name }}</option>
          }
        </select>
      </div>
    </div>
    <table class="table mb-0">
      <tbody>
        @for (row of rows(); track row[0]) {
          <tr>
            <th scope="row">
              <code>{{ row[0] }}</code>
            </th>
            <td>{{ row[1] }}</td>
          </tr>
        }
      </tbody>
    </table>
  `,
})
export class WeekExample {
  private readonly dates = inject(BsDateTimeService);
  protected readonly calendars: BsCalendarName[] = ['gregorian', 'persian', 'hijri', 'hebrew'];
  protected readonly day = signal('2027-01-01');
  protected readonly calendar = signal<BsCalendarName>('gregorian');

  protected readonly rows = computed(() => {
    const [day, options] = [this.day(), { calendar: this.calendar() }];
    if (!this.dates.isValid(day)) return [];
    const { week, year } = this.dates.getWeek(day, options);
    return [
      ['getWeek', `week ${week} of ${year}`],
      ['getWeeksInYear', this.dates.getWeeksInYear(day, options)],
      ['getWeekday', this.dates.getWeekday(day)],
      ['getWeekdayName', this.dates.getWeekdayName(day)],
      ['isWeekend', this.dates.isWeekend(day, options)],
      ['getMonthName', this.dates.getMonthName(day, options)],
      ['getQuarter', this.dates.getQuarter(day, options)],
      ['getDayOfYear', this.dates.getDayOfYear(day, options)],
      ['getDaysInMonth', this.dates.getDaysInMonth(day, options)],
      ['getDaysInYear', this.dates.getDaysInYear(day, options)],
      ['isLeapYear', this.dates.isLeapYear(day, options)],
    ];
  });
}
