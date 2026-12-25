import { Component, signal } from '@angular/core';
import { BsMoneyField } from '@whiteink/ngxb/money-input';

@Component({
  selector: 'app-basic-example',
  imports: [BsMoneyField],
  template: `
    @for (field of fields; track field.currency) {
      <label class="form-label" [class.mt-3]="!$first" [for]="field.currency">{{
        field.label
      }}</label>
      <bs-money-input
        [inputId]="field.currency"
        [currency]="field.currency"
        [locale]="field.locale"
        [currencyPlacement]="field.placement"
        [(value)]="amount"
      />
    }
    <p class="mt-3 mb-0">Value: {{ amount() ?? 'null' }}</p>
  `,
})
export class BasicExample {
  protected readonly amount = signal<number | null>(1250);
  protected readonly fields = [
    { currency: 'USD', locale: 'en-US', placement: 'start', label: 'US dollars' },
    { currency: 'EUR', locale: 'de-DE', placement: 'end', label: 'Euros, in German' },
    { currency: 'IRR', locale: 'fa-IR', placement: 'end', label: 'Rials, in Persian' },
    { currency: 'IRT', locale: 'fa-IR', placement: 'end', label: 'Tomans, in Persian' },
  ] as const;
}
