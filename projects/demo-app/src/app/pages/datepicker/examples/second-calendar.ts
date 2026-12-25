import { Component, computed, inject, signal } from '@angular/core';
import { BsCalendarGregorian, BsCalendarJalali, BsDatepicker } from '@whiteink/ngxb/datepicker';
import { DemoSettings } from '../../../core/settings';

@Component({
  selector: 'app-second-calendar-example',
  imports: [BsDatepicker],
  template: `
    <bs-datepicker
      aria-label="Departure date"
      [calendar]="calendar()"
      [secondaryCalendar]="other()"
      [secondaryLocale]="calendar().id === 'gregorian' ? 'fa' : 'en'"
      [(value)]="date"
    />
    <p class="form-text">
      The small number is the {{ calendar().id === 'gregorian' ? 'Jalali' : 'Gregorian' }} day.
    </p>
  `,
})
export class SecondCalendarExample {
  protected readonly calendar = inject(DemoSettings).calendar;
  protected readonly other = computed(() =>
    this.calendar().id === 'gregorian' ? BsCalendarJalali : BsCalendarGregorian,
  );
  protected readonly date = signal<string | null>('2026-12-25');
}
