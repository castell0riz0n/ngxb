import { Component, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { BsErrorSummary, BsForm, BsFormField } from '@whiteink/ngxb/form';
import { BsMoneyField } from '@whiteink/ngxb/money-input';
import { BsSelect } from '@whiteink/ngxb/select';

/** Belongs to both fields, so it is an error of the form. */
const fits = ({ value: { price, room } }: AbstractControl) =>
  price !== null && price < 80 && room === 'Suite'
    ? { price: 'A suite costs 80 euros or more.' }
    : null;

@Component({
  selector: 'app-summary-example',
  imports: [BsErrorSummary, BsForm, BsFormField, BsMoneyField, BsSelect, ReactiveFormsModule],
  template: `
    <form class="vstack gap-3" bsForm [formGroup]="form" (ngSubmit)="send()">
      <bs-error-summary headingLevel="3" />
      <bs-form-field label="Name">
        <input class="form-control" autocomplete="off" formControlName="name" />
      </bs-form-field>
      <bs-form-field label="Room">
        <bs-select [options]="rooms" formControlName="room" />
      </bs-form-field>
      <bs-form-field label="Most you want to pay" help="For one night.">
        <bs-money-input currency="EUR" formControlName="price" />
      </bs-form-field>
      <bs-form-field
        label="I have read the rules of the house"
        [messages]="{ required: 'Read the rules and tick this box.' }"
      >
        <div class="check"><input type="checkbox" formControlName="rules" /></div>
      </bs-form-field>
      <div><button type="submit" class="btn-solid theme-primary">Book</button></div>
      <p class="mb-0" role="status">{{ sent() }}</p>
    </form>
  `,
})
export class SummaryExample {
  protected readonly rooms = ['Single', 'Double', 'Suite'];
  protected readonly sent = signal('');
  protected readonly form = inject(FormBuilder).group(
    {
      name: ['', [Validators.required, Validators.minLength(2)]],
      room: ['Suite', Validators.required],
      price: [60 as number | null, Validators.required],
      rules: [false, Validators.requiredTrue],
    },
    { validators: fits },
  );

  protected send(): void {
    if (this.form.valid) this.sent.set('Booked.');
  }
}
