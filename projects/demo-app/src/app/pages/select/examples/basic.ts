import { Component, signal } from '@angular/core';
import { BsSelect } from '@whiteink/ngxb/select';

@Component({
  selector: 'app-basic-example',
  imports: [BsSelect],
  template: `
    <label class="form-label" for="class">Class</label>
    <bs-select
      inputId="class"
      clearable
      placeholder="Any class"
      [options]="classes"
      [(value)]="chosen"
    />
    <p class="mt-3 mb-0">Value: {{ chosen() ?? 'null' }}</p>
  `,
})
export class BasicExample {
  protected readonly classes = ['Economy', 'Business', 'First'];
  protected readonly chosen = signal<string | null>('Economy');
}
