import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { BsMask } from '@whiteink/ngxb/mask';

@Component({
  selector: 'app-form-example',
  imports: [BsMask, ReactiveFormsModule],
  template: `
    <label class="form-label" for="iban">German IBAN</label>
    <input
      id="iban"
      autocomplete="off"
      class="form-control"
      [class.is-invalid]="iban.touched && iban.invalid"
      aria-describedby="iban-error"
      bsMask="DE00 0000 0000 0000 0000 00"
      [formControl]="iban"
    />
    <div class="invalid-feedback" id="iban-error">
      @if (iban.hasError('bsMask')) {
        An IBAN from Germany has 22 signs.
      } @else {
        Enter your IBAN.
      }
    </div>
    <p class="mt-3 mb-0">Value: {{ iban.value || 'empty' }}, {{ iban.status }}</p>
  `,
})
export class FormExample {
  protected readonly iban = new FormControl('', {
    nonNullable: true,
    validators: Validators.required,
  });
}
