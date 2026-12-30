import { Component } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import {
  bsFakeBankCard,
  bsFakeNationalId,
  bsFakeSheba,
  BsPersianText,
  BsPersianValidators,
} from '@whiteink/ngxb/persian';

@Component({
  selector: 'app-checks-example',
  imports: [BsPersianText, ReactiveFormsModule],
  template: `
    <form class="d-grid gap-3" novalidate [formGroup]="form">
      @for (field of fields; track field.name) {
        <div>
          <label class="form-label" [for]="'checks-' + field.name">{{ field.label }}</label>
          <input
            class="form-control"
            dir="ltr"
            autocomplete="off"
            bsPersianText
            digits="latn"
            [id]="'checks-' + field.name"
            [attr.aria-describedby]="'checks-' + field.name + '-error'"
            [attr.aria-invalid]="form.controls[field.name].invalid"
            [class.is-invalid]="form.controls[field.name].invalid"
            [formControlName]="field.name"
          />
          <div class="invalid-feedback" [id]="'checks-' + field.name + '-error'">
            @if (form.controls[field.name].invalid) {
              {{ field.error }}
            }
          </div>
        </div>
      }
    </form>
  `,
})
export class ChecksExample {
  protected readonly form = new FormGroup({
    person: new FormControl(bsFakeNationalId(123456), BsPersianValidators.nationalId),
    card: new FormControl(bsFakeBankCard(123456), BsPersianValidators.bankCard),
    sheba: new FormControl(bsFakeSheba(123456), BsPersianValidators.sheba),
    mobile: new FormControl('0912 000', BsPersianValidators.mobile),
  });
  protected readonly fields = [
    { name: 'person', label: 'National ID', error: 'One of the ten digits is not right.' },
    { name: 'card', label: 'Bank card', error: 'One of the 16 digits is not right.' },
    { name: 'sheba', label: 'Sheba', error: 'IR and 24 digits. One of them is not right.' },
    { name: 'mobile', label: 'Mobile number', error: 'Such as 0912 000 0000.' },
  ] as const;
}
