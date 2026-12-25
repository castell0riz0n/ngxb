import { Component, signal } from '@angular/core';
import { BsDialog, BsDialogClose } from '@whiteink/ngxb/dialog';

@Component({
  selector: 'app-static-example',
  imports: [BsDialog, BsDialogClose],
  template: `
    <button type="button" class="btn-solid theme-primary" (click)="open.set(true)">Open</button>

    <dialog
      bsDialog
      backdrop="static"
      keyboard="false"
      aria-labelledby="static-title"
      [(open)]="open"
    >
      <div class="dialog-header">
        <h3 class="dialog-title" id="static-title">Choose one</h3>
      </div>
      <div class="dialog-body">Escape and a press outside do not close this one.</div>
      <div class="dialog-footer">
        <button type="button" class="btn-outline theme-secondary" [bsDialogClose]="'later'">
          Later
        </button>
        <button type="button" class="btn-solid theme-primary" [bsDialogClose]="'now'">Now</button>
      </div>
    </dialog>
  `,
})
export class StaticExample {
  protected readonly open = signal(false);
}
