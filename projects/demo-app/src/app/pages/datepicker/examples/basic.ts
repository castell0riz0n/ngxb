import { JsonPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { BsInputDatepicker } from '@whiteink/ngxb/datepicker';
import { DemoSettings } from '../../../core/settings';

@Component({
  selector: 'app-basic-example',
  imports: [BsInputDatepicker, JsonPipe],
  template: `
    <label class="form-label" for="basic">Departure date</label>
    <input class="form-control" id="basic" bsDatepicker [calendar]="calendar()" [(value)]="date" />
    <p class="form-text">
      Value: <code>{{ date() | json }}</code>
    </p>
  `,
})
export class BasicExample {
  protected readonly calendar = inject(DemoSettings).calendar;
  protected readonly date = signal<string | null>('2026-12-25');
}
