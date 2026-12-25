import { Component, signal } from '@angular/core';
import { BsAutocomplete } from '@whiteink/ngxb/autocomplete';

@Component({
  selector: 'app-basic-example',
  imports: [BsAutocomplete],
  template: `
    <label class="form-label" for="job">Job title</label>
    <bs-autocomplete inputId="job" clearable [options]="jobs" [(value)]="job" />
    <p class="mt-3 mb-0">Value: "{{ job() }}"</p>
  `,
})
export class BasicExample {
  protected readonly jobs = ['Accountant', 'Architect', 'Electrician', 'Nurse', 'Teacher'];
  protected readonly job = signal('');
}
