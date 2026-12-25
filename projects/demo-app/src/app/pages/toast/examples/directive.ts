import { Component, signal } from '@angular/core';
import { BsToast, BsToastDismiss } from '@whiteink/ngxb/toast';

@Component({
  selector: 'app-directive-example',
  imports: [BsToast, BsToastDismiss],
  template: `
    <button type="button" class="btn-outline theme-secondary mb-3" (click)="open.set(!open())">
      {{ open() ? 'Hide' : 'Show' }}
    </button>
    <div bsToast [(open)]="open" [autohide]="false">
      <div class="toast-header">
        <strong class="me-auto">Shiraz</strong>
        <small>Today</small>
        <button type="button" class="btn-close" aria-label="Close" bsToastDismiss></button>
      </div>
      <div class="toast-body">Your train leaves at 14:20 from platform 3.</div>
    </div>
  `,
})
export class DirectiveExample {
  protected readonly open = signal(true);
}
