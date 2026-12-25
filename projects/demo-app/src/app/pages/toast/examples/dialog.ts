import { Component, inject, signal } from '@angular/core';
import { BsDialog, BsDialogDismiss } from '@whiteink/ngxb/dialog';
import { BsToastService } from '@whiteink/ngxb/toast';

@Component({
  selector: 'app-dialog-example',
  imports: [BsDialog, BsDialogDismiss],
  template: `
    <button type="button" class="btn-outline theme-secondary" (click)="open.set(true)">
      Open dialog
    </button>
    <dialog bsDialog [(open)]="open" aria-labelledby="share-title">
      <div class="dialog-header">
        <h3 class="dialog-title" id="share-title">Share trip</h3>
        <button type="button" class="btn-close" aria-label="Close" bsDialogDismiss></button>
      </div>
      <div class="dialog-body">
        <button
          type="button"
          class="btn-solid theme-primary"
          (click)="toasts.show('The link is copied.')"
        >
          Copy link
        </button>
      </div>
    </dialog>
  `,
})
export class DialogExample {
  protected readonly toasts = inject(BsToastService);
  protected readonly open = signal(false);
}
