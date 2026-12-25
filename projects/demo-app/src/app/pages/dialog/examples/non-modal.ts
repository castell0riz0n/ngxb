import { Component, signal } from '@angular/core';
import { BsDialog, BsDialogDismiss } from '@whiteink/ngxb/dialog';

@Component({
  selector: 'app-non-modal-example',
  imports: [BsDialog, BsDialogDismiss],
  template: `
    <button type="button" class="btn-solid theme-primary" (click)="open.set(!open())">
      {{ open() ? 'Hide' : 'Show' }} the tip
    </button>

    <dialog bsDialog size="sm" modal="false" aria-labelledby="non-modal-title" [(open)]="open">
      <div class="dialog-header">
        <h3 class="dialog-title" id="non-modal-title">Tip</h3>
        <button type="button" class="btn-close" aria-label="Close" bsDialogDismiss></button>
      </div>
      <div class="dialog-body">You can still scroll and use the page.</div>
    </dialog>
  `,
})
export class NonModalExample {
  protected readonly open = signal(false);
}
