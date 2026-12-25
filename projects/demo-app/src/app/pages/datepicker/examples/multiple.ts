import { JsonPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { BsDatepicker } from '@whiteink/ngxb/datepicker';
import { DemoSettings } from '../../../core/settings';

@Component({
  selector: 'app-multiple-example',
  imports: [BsDatepicker, JsonPipe],
  template: `
    <bs-datepicker aria-label="Days off" mode="multiple" [calendar]="calendar()" [(value)]="days" />
    <p class="form-text">
      Value: <code>{{ days() | json }}</code>
    </p>
  `,
})
export class MultipleExample {
  protected readonly calendar = inject(DemoSettings).calendar;
  protected readonly days = signal(['2026-12-24', '2026-12-25', '2026-12-31']);
}
