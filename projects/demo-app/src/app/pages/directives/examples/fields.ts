import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BsNumericOnly, BsTrim } from '@whiteink/ngxb/directives';

@Component({
  selector: 'app-fields-example',
  imports: [BsNumericOnly, BsTrim, FormsModule],
  template: `
    <div class="mb-3">
      <label class="form-label" for="fields-name">Name, without the spaces around it</label>
      <input
        class="form-control"
        id="fields-name"
        name="name"
        autocomplete="off"
        bsTrim
        [(ngModel)]="name"
      />
    </div>
    <div class="mb-3">
      <label class="form-label" for="fields-code">Only digits, such as 12, ۱۲ or ١٢</label>
      <input
        class="form-control"
        id="fields-code"
        name="code"
        autocomplete="off"
        bsNumericOnly
        [(ngModel)]="code"
      />
    </div>
    <div class="mb-3">
      <label class="form-label" for="fields-degrees">Degrees, also below zero</label>
      <input
        class="form-control"
        id="fields-degrees"
        name="degrees"
        autocomplete="off"
        bsNumericOnly
        allowDecimal
        allowNegative
        [(ngModel)]="degrees"
      />
    </div>
    <p class="mb-0">[{{ name() }}] [{{ code() }}] [{{ degrees() }}]</p>
  `,
})
export class FieldsExample {
  protected readonly name = signal('');
  protected readonly code = signal('');
  protected readonly degrees = signal('');
}
