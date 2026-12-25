import { Component, inject, signal, TemplateRef, viewChild } from '@angular/core';
import {
  BsActiveDialog,
  BsDialog,
  BsDialogClose,
  BsDialogDismiss,
  BsDialogService,
} from '@whiteink/ngxb/dialog';

@Component({
  selector: 'app-unsaved-example',
  imports: [BsDialog, BsDialogClose, BsDialogDismiss],
  template: `
    <button type="button" class="btn-solid theme-primary" (click)="open.set(true)">
      Write a note
    </button>

    <dialog
      bsDialog
      aria-labelledby="unsaved-title"
      [(open)]="open"
      [beforeDismiss]="mayLeave"
      (hidden)="note.set('')"
    >
      <div class="dialog-header">
        <h3 class="dialog-title" id="unsaved-title">Note</h3>
        <button type="button" class="btn-close" aria-label="Close" bsDialogDismiss></button>
      </div>
      <div class="dialog-body">
        <label class="form-label" for="unsaved-note">Text</label>
        <textarea
          class="form-control"
          id="unsaved-note"
          #text
          [value]="note()"
          (input)="note.set(text.value)"
        ></textarea>
      </div>
      <div class="dialog-footer">
        <button type="button" class="btn-solid theme-primary" [bsDialogClose]="note()">Save</button>
      </div>
    </dialog>

    <ng-template #question>
      <div class="dialog-body">Throw the note away?</div>
      <div class="dialog-footer">
        <button type="button" class="btn-outline theme-secondary" [bsDialogClose]="false">
          Keep writing
        </button>
        <button type="button" class="btn-solid theme-danger" [bsDialogClose]="true">
          Throw away
        </button>
      </div>
    </ng-template>
  `,
})
export class UnsavedExample {
  private readonly dialogs = inject(BsDialogService);
  private readonly question =
    viewChild.required<TemplateRef<{ $implicit: BsActiveDialog<boolean> }>>('question');
  protected readonly open = signal(false);
  protected readonly note = signal('');

  protected readonly mayLeave = async () => {
    if (!this.note()) return true;
    const { result } = this.dialogs.open(this.question(), { size: 'sm', ariaLabel: 'Throw away?' });
    const answer = await result;
    return answer.closed && answer.value;
  };
}
