import { JsonPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { BsInputDatepicker } from '@whiteink/ngxb/datepicker';
import { DemoSettings } from '../../../core/settings';

@Component({
  selector: 'app-with-button-example',
  imports: [BsInputDatepicker, JsonPipe],
  template: `
    <label class="form-label" for="with-button">Departure date</label>
    <div class="input-group">
      <input
        class="form-control"
        id="with-button"
        bsDatepicker
        [toggleElement]="toggle"
        [showOnFocus]="false"
        [calendar]="calendar()"
        [(value)]="date"
      />
      <button #toggle type="button" class="btn-outline theme-secondary" aria-label="Choose a date">
        <i class="bi bi-calendar3" aria-hidden="true"></i>
      </button>
    </div>
    <p class="form-text">
      Value: <code>{{ date() | json }}</code>
    </p>
  `,
})
export class WithButtonExample {
  protected readonly calendar = inject(DemoSettings).calendar;
  protected readonly date = signal<string | null>(null);
}
