import { Component, signal } from '@angular/core';
import { BsDialog, BsDialogClose, BsDialogDismiss } from '@whiteink/ngxb/dialog';

@Component({
  selector: 'app-basic-example',
  imports: [BsDialog, BsDialogClose, BsDialogDismiss],
  template: `
    <button type="button" class="btn-solid theme-primary" (click)="open.set(true)">
      Delete trip
    </button>
    <p class="form-text" role="status">{{ answer() }}</p>

    <dialog
      bsDialog
      aria-labelledby="basic-title"
      [(open)]="open"
      (closed)="answer.set('Trip deleted.')"
      (dismissed)="answer.set('Trip kept.')"
    >
      <div class="dialog-header">
        <h3 class="dialog-title" id="basic-title">Delete this trip?</h3>
        <button type="button" class="btn-close" aria-label="Close" bsDialogDismiss></button>
      </div>
      <div class="dialog-body">The booking and its receipts are removed.</div>
      <div class="dialog-footer">
        <button type="button" class="btn-outline theme-secondary" bsDialogDismiss>Keep it</button>
        <button type="button" class="btn-solid theme-danger" [bsDialogClose]="true">Delete</button>
      </div>
    </dialog>
  `,
})
export class BasicExample {
  protected readonly open = signal(false);
  protected readonly answer = signal('');
}
