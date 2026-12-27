import { Component, signal } from '@angular/core';
import { BsClickOutside } from '@whiteink/ngxb/directives';

@Component({
  selector: 'app-click-outside-example',
  imports: [BsClickOutside],
  template: `
    <button
      #toggle
      type="button"
      class="btn-solid theme-primary"
      aria-controls="click-outside-panel"
      [attr.aria-expanded]="isOpen()"
      (click)="isOpen.set(!isOpen())"
    >
      {{ isOpen() ? 'Close' : 'Open' }} the filters
    </button>
    <div id="click-outside-panel">
      @if (isOpen()) {
        <div class="card mt-3" [ignoreElements]="[toggle]" (bsClickOutside)="isOpen.set(false)">
          <div class="card-body">Click anywhere outside of this card.</div>
        </div>
      }
    </div>
  `,
})
export class ClickOutsideExample {
  protected readonly isOpen = signal(false);
}
