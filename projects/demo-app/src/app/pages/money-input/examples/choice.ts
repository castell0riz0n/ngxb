import { JsonPipe } from '@angular/common';
import { Component, signal } from '@angular/core';
import { BsMoney, BsMoneyField } from '@whiteink/ngxb/money-input';

@Component({
  selector: 'app-choice-example',
  imports: [BsMoneyField, JsonPipe],
  template: `
    <label class="form-label" for="price">Price</label>
    <bs-money-input
      inputId="price"
      currencyDisplay="code"
      [currencies]="['EUR', 'USD', 'JPY']"
      [(value)]="price"
    />
    <p class="mt-3 mb-0">Value: {{ price() | json }}</p>
  `,
})
export class ChoiceExample {
  protected readonly price = signal<BsMoney | number | null>({ amount: 19.9, currency: 'EUR' });
}
