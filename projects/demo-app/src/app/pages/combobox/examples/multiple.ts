import { Component, signal } from '@angular/core';
import { BsCombobox } from '@whiteink/ngxb/combobox';

@Component({
  selector: 'app-multiple-example',
  imports: [BsCombobox],
  template: `
    <label class="form-label" for="interests">Interests, up to three</label>
    <bs-combobox
      inputId="interests"
      multiple
      allowCustom
      maxItems="3"
      placeholder="Add one"
      [options]="interests"
      [(value)]="chosen"
    />
  `,
})
export class MultipleExample {
  protected readonly interests = ['Architecture', 'Food', 'History', 'Hiking', 'Music'];
  protected readonly chosen = signal(['Food', 'History']);
}
