import { JsonPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { BsDatepicker, BsDateRange } from '@whiteink/ngxb/datepicker';
import { DemoSettings } from '../../../core/settings';

@Component({
  selector: 'app-two-months-example',
  imports: [BsDatepicker, JsonPipe],
  template: `
    <bs-datepicker
      aria-label="Stay"
      mode="range"
      [displayMonths]="2"
      [calendar]="calendar()"
      [(value)]="stay"
    />
    <p class="form-text">
      Value: <code>{{ stay() | json }}</code>
    </p>
  `,
})
export class TwoMonthsExample {
  protected readonly calendar = inject(DemoSettings).calendar;
  protected readonly stay = signal<BsDateRange<string> | null>({
    start: '2026-12-28',
    end: '2027-01-04',
  });
}
