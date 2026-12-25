import { Component, signal } from '@angular/core';
import { BsButtonToggle } from '@whiteink/ngxb/button';

@Component({
  selector: 'app-basic-example',
  imports: [BsButtonToggle],
  template: `
    <button class="btn-outline theme-secondary" bsButtonToggle [(pressed)]="isSaved">
      Save this trip
    </button>
    <p class="mt-3 mb-0">{{ isSaved() ? 'It is in your list.' : 'It is not in your list.' }}</p>
  `,
})
export class BasicExample {
  protected readonly isSaved = signal(false);
}
