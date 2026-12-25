import { Component, signal } from '@angular/core';
import { BsMoneyInput } from '@whiteink/ngxb/money-input';

@Component({
  selector: 'app-directive-example',
  imports: [BsMoneyInput],
  template: `
    <label class="form-label" for="budget">Budget</label>
    <div class="form-control form-adorn">
      <span class="form-adorn-text" id="budget-unit">{{ budget.symbol() }}</span>
      <input
        id="budget"
        class="form-ghost"
        aria-describedby="budget-unit"
        bsMoneyInput
        #budget="bsMoneyInput"
        currency="GBP"
        [(value)]="amount"
      />
    </div>
    <p class="mt-3 mb-0">Value: {{ amount() ?? 'null' }}</p>
  `,
})
export class DirectiveExample {
  protected readonly amount = signal<number | null>(500);
}
