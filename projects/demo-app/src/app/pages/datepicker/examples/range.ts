import { JsonPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { BsDateRange, BsInputDatepicker } from '@whiteink/ngxb/datepicker';
import { DemoSettings } from '../../../core/settings';

@Component({
  selector: 'app-range-example',
  imports: [BsInputDatepicker, JsonPipe],
  template: `
    <label class="form-label" for="range">Stay</label>
    <div class="input-group">
      <input
        class="form-control"
        id="range"
        bsDatepicker
        #picker="bsDatepicker"
        mode="range"
        [calendar]="calendar()"
        [(value)]="stay"
      />
      <button type="button" class="btn-outline theme-secondary" (click)="picker.clear()">
        Clear
      </button>
    </div>
    <p class="form-text">
      Value: <code>{{ stay() | json }}</code>
    </p>
  `,
})
export class RangeExample {
  protected readonly calendar = inject(DemoSettings).calendar;
  protected readonly stay = signal<BsDateRange<string> | null>({
    start: '2026-12-22',
    end: '2026-12-26',
  });
}
