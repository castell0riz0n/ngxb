import { Component, signal } from '@angular/core';
import { BsDialog, BsDialogDismiss } from '@whiteink/ngxb/dialog';

@Component({
  selector: 'app-scrollable-example',
  imports: [BsDialog, BsDialogDismiss],
  template: `
    <button type="button" class="btn-solid theme-primary" (click)="open.set(true)">
      Read the terms
    </button>

    <dialog bsDialog scrollable aria-labelledby="scrollable-title" [(open)]="open">
      <div class="dialog-header">
        <h3 class="dialog-title" id="scrollable-title">Terms</h3>
        <button type="button" class="btn-close" aria-label="Close" bsDialogDismiss></button>
      </div>
      <div class="dialog-body" tabindex="0" role="region" aria-labelledby="scrollable-title">
        @for (number of numbers; track number) {
          <p>{{ number }}. You may change or cancel a trip until the day before it starts.</p>
        }
      </div>
      <div class="dialog-footer">
        <button type="button" class="btn-solid theme-primary" bsDialogDismiss>Done</button>
      </div>
    </dialog>
  `,
})
export class ScrollableExample {
  protected readonly open = signal(false);
  protected readonly numbers = Array.from({ length: 40 }, (_, index) => index + 1);
}
