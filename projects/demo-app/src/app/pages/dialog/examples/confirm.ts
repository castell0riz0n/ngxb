import { Component, inject, signal } from '@angular/core';
import { BsDialogService } from '@whiteink/ngxb/dialog';

@Component({
  selector: 'app-dialog-confirm-example',
  template: `
    <div class="d-flex flex-wrap align-items-center gap-3">
      <button type="button" class="btn-solid theme-primary" (click)="send()">Send the plan</button>
      <button type="button" class="btn-outline theme-danger" (click)="remove()">
        Delete the trip
      </button>
      <span aria-live="polite">{{ last() }}</span>
    </div>
  `,
})
export class ConfirmExample {
  private readonly dialogs = inject(BsDialogService);
  protected readonly last = signal('');

  protected async send(): Promise<void> {
    const isSure = await this.dialogs.confirm({
      title: 'Send the plan?',
      message: 'Everyone who travels with you gets an e-mail.',
      confirmText: 'Send',
    });
    this.last.set(isSure ? 'Sent' : 'Not sent');
  }

  protected async remove(): Promise<void> {
    const isSure = await this.dialogs.confirm({
      title: 'Delete the trip?',
      message: 'Its photos go too. This cannot be undone.',
      confirmText: 'Delete',
      cancelText: 'Keep it',
      variant: 'danger',
    });
    this.last.set(isSure ? 'Deleted' : 'Kept');
  }
}
