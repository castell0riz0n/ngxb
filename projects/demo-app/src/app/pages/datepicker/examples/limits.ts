import { JsonPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { BsDateStruct, BsDayInfo, BsInputDatepicker } from '@whiteink/ngxb/datepicker';
import { DemoSettings } from '../../../core/settings';

@Component({
  selector: 'app-limits-example',
  imports: [BsInputDatepicker, JsonPipe],
  template: `
    <label class="form-label" for="limits">Appointment</label>
    <input
      class="form-control"
      id="limits"
      bsDatepicker
      [minDate]="min"
      [maxDate]="max"
      [markDisabled]="isFriday"
      [calendar]="calendar()"
      [(value)]="date"
    />
    <p class="form-text">From today, for 60 days. Closed on Fridays.</p>
    <p class="form-text">
      Value: <code>{{ date() | json }}</code>
    </p>
  `,
})
export class LimitsExample {
  protected readonly calendar = inject(DemoSettings).calendar;
  protected readonly date = signal<string | null>(null);
  protected readonly min = isoDate(0);
  protected readonly max = isoDate(60);
  protected readonly isFriday = (date: BsDateStruct, { calendar }: BsDayInfo<string>) =>
    calendar.getDayOfWeek(date) === 5;
}

/** The local date some days from now, as `YYYY-MM-DD`. Swedish happens to write dates that way. */
function isoDate(daysFromNow: number): string {
  const date = new Date();
  date.setDate(date.getDate() + daysFromNow);
  return date.toLocaleDateString('sv');
}
