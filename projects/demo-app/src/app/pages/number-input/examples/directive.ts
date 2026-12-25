import { Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { BsNumberInput, BsNumberStep } from '@whiteink/ngxb/number-input';

@Component({
  selector: 'app-directive-example',
  imports: [BsNumberInput, BsNumberStep, ReactiveFormsModule],
  template: `
    <form [formGroup]="form">
      <label class="form-label" for="seats">Seats, at most 8</label>
      <div class="input-group">
        <button class="btn-outline theme-secondary" [bsNumberStep]="-1" [for]="seats">−</button>
        <input
          id="seats"
          class="form-control"
          [class.is-invalid]="form.invalid"
          bsNumberInput
          #seats="bsNumberInput"
          formControlName="seats"
          decimals="0"
          min="1"
          max="8"
        />
        <button class="btn-outline theme-secondary" [bsNumberStep]="1" [for]="seats">+</button>
      </div>
    </form>
    <p class="mt-3 mb-0">Value: {{ form.value.seats ?? 'null' }}, {{ form.status }}</p>
  `,
})
export class DirectiveExample {
  protected readonly form = inject(NonNullableFormBuilder).group({ seats: [2 as number | null] });
}
