import { Component, signal } from '@angular/core';
import { BsMask } from '@whiteink/ngxb/mask';

@Component({
  selector: 'app-basic-example',
  imports: [BsMask],
  template: `
    <label class="form-label" for="phone">Phone</label>
    <input
      id="phone"
      class="form-control"
      type="tel"
      autocomplete="tel"
      placeholder="(021) 555-0123"
      bsMask="(000) 000-0000"
      [(value)]="phone"
    />
    <label class="form-label mt-3" for="plate">Licence plate</label>
    <input
      id="plate"
      class="form-control"
      placeholder="AB-1234"
      bsMask="AA-0000"
      #plate="bsMask"
      [(value)]="number"
    />
    <p class="mt-3 mb-0">
      Values: {{ phone() || 'empty' }}, {{ number() || 'empty' }}
      {{ plate.isComplete() ? '(complete)' : '' }}
    </p>
  `,
})
export class BasicExample {
  protected readonly phone = signal('');
  protected readonly number = signal('');
}
