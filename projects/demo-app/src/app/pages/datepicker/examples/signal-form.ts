import { JsonPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { form, FormField, required } from '@angular/forms/signals';
import { BsInputDatepicker } from '@whiteink/ngxb/datepicker';
import { DemoSettings } from '../../../core/settings';

@Component({
  selector: 'app-signal-form-example',
  imports: [BsInputDatepicker, FormField, JsonPipe],
  template: `
    <label class="form-label" for="signal">Delivery date</label>
    <input
      class="form-control"
      id="signal"
      bsDatepicker
      aria-describedby="signal-error"
      [class.is-invalid]="fields.date().touched() && fields.date().invalid()"
      [formField]="fields.date"
      [calendar]="calendar()"
    />
    <div class="invalid-feedback" id="signal-error">
      @for (error of fields.date().errors(); track error.kind) {
        @if (error.kind === 'bsDateInvalid') {
          <div>This is not a date in the calendar on screen.</div>
        } @else if (fields.date().errors().length === 1) {
          <div>{{ error.message }}</div>
        }
      }
    </div>
    <p class="form-text">
      Value: <code>{{ model() | json }}</code>
    </p>
  `,
})
export class SignalFormExample {
  protected readonly calendar = inject(DemoSettings).calendar;
  protected readonly model = signal<{ date: string | null }>({ date: null });
  protected readonly fields = form(this.model, (path) => {
    required(path.date, { message: 'Choose a date.' });
  });
}
