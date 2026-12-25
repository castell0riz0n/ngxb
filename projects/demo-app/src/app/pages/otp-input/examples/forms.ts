import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { BsOtpInput } from '@whiteink/ngxb/otp-input';

@Component({
  selector: 'app-forms-example',
  imports: [BsOtpInput, ReactiveFormsModule],
  template: `
    <form [formGroup]="form">
      <label class="form-label" for="pin-new">New PIN</label>
      <div class="otp mb-3">
        <input id="pin-new" bsOtpInput length="4" autocomplete="off" formControlName="pin" />
      </div>
      <button type="submit" class="btn-solid theme-primary" [disabled]="form.invalid">Save</button>
      <button type="reset" class="btn-outline theme-secondary ms-2">Clear</button>
    </form>
  `,
})
export class FormsExample {
  protected readonly form = inject(FormBuilder).nonNullable.group({
    pin: ['', [Validators.required, Validators.minLength(4)]],
  });
}
