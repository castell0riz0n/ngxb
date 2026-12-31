import { Component, inject, signal } from '@angular/core';
import { email, form, FormField, max, min, required } from '@angular/forms/signals';
import { BsCombobox } from '@whiteink/ngxb/combobox';
import { BsInputDatepicker } from '@whiteink/ngxb/datepicker';
import { BsForm, BsFormField } from '@whiteink/ngxb/form';
import { BsNumberField } from '@whiteink/ngxb/number-input';
import { DemoSettings } from '../../../core/settings';

@Component({
  selector: 'app-basic-example',
  imports: [BsCombobox, BsForm, BsFormField, BsInputDatepicker, BsNumberField, FormField],
  template: `
    <form class="vstack gap-3" [bsForm]="fields" (submit)="send()">
      <bs-form-field label="E-mail" help="We only write to you about this trip.">
        <input class="form-control" type="email" dir="ltr" [formField]="fields.email" />
      </bs-form-field>
      <bs-form-field label="City" [messages]="{ required: 'Choose a city.' }">
        <bs-combobox search [options]="cities" [formField]="fields.city" />
      </bs-form-field>
      <bs-form-field label="Day">
        <input
          class="form-control"
          bsDatepicker
          minDate="2027-01-01"
          [calendar]="calendar()"
          [formField]="fields.day"
        />
      </bs-form-field>
      <bs-form-field label="Guests">
        <bs-number-input showSteppers [formField]="fields.guests" />
      </bs-form-field>
      <div><button type="submit" class="btn-solid theme-primary">Book</button></div>
      <p class="mb-0" role="status">{{ sent() }}</p>
    </form>
  `,
})
export class BasicExample {
  protected readonly calendar = inject(DemoSettings).calendar;
  protected readonly cities = ['Amsterdam', 'Isfahan', 'London', 'Shiraz'];
  protected readonly sent = signal('');
  private readonly trip = signal({
    email: '',
    city: null as string | null,
    day: null as string | null,
    guests: 2 as number | null,
  });
  protected readonly fields = form(this.trip, (path) => {
    required(path.email);
    email(path.email);
    required(path.city);
    required(path.day);
    required(path.guests);
    min(path.guests, 1);
    max(path.guests, 8);
  });

  protected send(): void {
    // The form has already shown what is wrong.
    if (!this.fields().valid()) return;
    this.sent.set(`Booked: ${this.trip().city}.`);
  }
}
