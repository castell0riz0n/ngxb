import { Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { BsTimeInput } from '@whiteink/ngxb/time-input';

@Component({
  selector: 'app-directive-example',
  imports: [BsTimeInput, ReactiveFormsModule],
  template: `
    <label class="form-label" for="call">When may we call? Between 8:00 and 17:00</label>
    <input
      bsTimeInput
      class="form-control"
      id="call"
      hourCycle="h23"
      minTime="08:00"
      maxTime="17:00"
      aria-describedby="call-error"
      [class.is-invalid]="call.invalid"
      [formControl]="call"
    />
    <div class="invalid-feedback" id="call-error">
      {{
        call.hasError('bsTimeInvalid') ? 'Enter a time, such as 9:30.' : 'We are not there then.'
      }}
    </div>
  `,
})
export class DirectiveExample {
  protected readonly call = new FormControl<string | null>('09:30');
}
