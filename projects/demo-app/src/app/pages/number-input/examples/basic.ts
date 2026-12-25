import { Component, signal } from '@angular/core';
import { BsNumberField } from '@whiteink/ngxb/number-input';

@Component({
  selector: 'app-basic-example',
  imports: [BsNumberField],
  template: `
    <label class="form-label" for="nights">Nights</label>
    <bs-number-input
      inputId="nights"
      showSteppers
      [allowDecimal]="false"
      min="1"
      max="30"
      [(value)]="nights"
    />
    <label class="form-label mt-3" for="weight">Weight in kilograms</label>
    <bs-number-input inputId="weight" clearable decimals="2" min="0" [(value)]="weight" />
    <p class="mt-3 mb-0">Values: {{ nights() ?? 'null' }}, {{ weight() ?? 'null' }}</p>
  `,
})
export class BasicExample {
  protected readonly nights = signal<number | null>(3);
  protected readonly weight = signal<number | null>(1250.5);
}
