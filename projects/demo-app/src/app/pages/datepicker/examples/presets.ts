import { JsonPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import {
  BsDatepickerPreset,
  BsDatepickerPresetName,
  BsDateRange,
  BsInputDatepicker,
} from '@whiteink/ngxb/datepicker';
import { DemoSettings } from '../../../core/settings';

@Component({
  selector: 'app-presets-example',
  imports: [BsInputDatepicker, JsonPipe],
  template: `
    <label class="form-label" for="period">Period of the report</label>
    <input
      class="form-control"
      id="period"
      bsDatepicker
      mode="range"
      [calendar]="calendar()"
      [presets]="presets"
      [(value)]="period"
    />
    <p class="form-text">
      Value: <code>{{ period() | json }}</code>
    </p>
  `,
})
export class PresetsExample {
  protected readonly calendar = inject(DemoSettings).calendar;
  protected readonly period = signal<BsDateRange<string> | null>(null);
  protected readonly presets: (BsDatepickerPresetName | BsDatepickerPreset<string>)[] = [
    'today',
    'last7Days',
    'thisMonth',
    'lastMonth',
    'thisYear',
    {
      label: 'Last 3 months',
      // Months of the calendar on screen.
      range: (today, { calendar }) => ({ start: calendar.getPrev(today, 'm', 3), end: today }),
    },
    { label: 'Winter sale', range: { start: '2026-12-26', end: '2027-01-09' } },
  ];
}
