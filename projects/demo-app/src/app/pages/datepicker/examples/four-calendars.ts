import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import {
  BsCalendarGregorian,
  BsCalendarHebrew,
  BsCalendarHijri,
  BsCalendarJalali,
  BsDatepicker,
} from '@whiteink/ngxb/datepicker';

@Component({
  selector: 'app-four-calendars-example',
  imports: [BsDatepicker, JsonPipe],
  template: `
    <div class="calendars">
      @for (item of calendars; track item.name) {
        <section>
          <h3 class="h6">{{ item.name }}</h3>
          <bs-datepicker
            [dir]="item.calendar.defaultDir"
            [aria-label]="item.name"
            [calendar]="item.calendar"
            [locale]="item.locale"
            [(value)]="date"
          />
        </section>
      }
    </div>
    <p class="form-text">
      Value: <code>{{ date() | json }}</code>
    </p>
  `,
  styles: `
    .calendars {
      display: flex;
      flex-wrap: wrap;
      gap: 1.5rem;
    }
  `,
})
export class FourCalendarsExample {
  protected readonly calendars = [
    { name: 'Gregorian', calendar: new BsCalendarGregorian(), locale: 'en' },
    { name: 'Jalali', calendar: new BsCalendarJalali(), locale: 'fa' },
    { name: 'Hijri', calendar: new BsCalendarHijri(), locale: 'ar' },
    { name: 'Hebrew', calendar: new BsCalendarHebrew(), locale: 'he' },
  ];
  protected readonly date = signal<string | null>('2026-12-25');
}
