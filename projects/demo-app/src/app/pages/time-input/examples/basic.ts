import { Component, signal } from '@angular/core';
import { BsTimeField } from '@whiteink/ngxb/time-input';

@Component({
  selector: 'app-basic-example',
  imports: [BsTimeField],
  template: `
    <label class="form-label" for="opens">The library opens at</label>
    <bs-time-input inputId="opens" minTime="07:00" maxTime="20:00" step="30" [(value)]="opens" />
    <p class="mt-3 mb-0">Value: {{ opens() ?? 'null' }}</p>
  `,
})
export class BasicExample {
  protected readonly opens = signal<string | null>('09:30');
}
