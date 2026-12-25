import { Component, signal } from '@angular/core';
import { BsMultiselect } from '@whiteink/ngxb/multiselect';

@Component({
  selector: 'app-basic-example',
  imports: [BsMultiselect],
  template: `
    <label class="form-label" for="days">Open on</label>
    <bs-multiselect
      inputId="days"
      search
      clearable
      maxChips="3"
      placeholder="Choose days"
      [options]="days"
      [(value)]="open"
    />
  `,
})
export class BasicExample {
  protected readonly days = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
  ];
  protected readonly open = signal(['Monday', 'Tuesday', 'Wednesday', 'Thursday']);
}
