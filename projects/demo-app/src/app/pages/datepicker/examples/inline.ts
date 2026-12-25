import { JsonPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { BsDatepicker } from '@whiteink/ngxb/datepicker';
import { DemoSettings } from '../../../core/settings';

@Component({
  selector: 'app-inline-example',
  imports: [BsDatepicker, JsonPipe],
  template: `
    <bs-datepicker aria-label="Departure date" [calendar]="calendar()" [(value)]="date" />
    <p class="form-text">
      Value: <code>{{ date() | json }}</code>
    </p>
  `,
})
export class InlineExample {
  protected readonly calendar = inject(DemoSettings).calendar;
  protected readonly date = signal<string | null>('2026-12-25');
}
