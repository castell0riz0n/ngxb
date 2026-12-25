import { Component, signal } from '@angular/core';
import { BsAlert, BsAlertDismiss } from '@whiteink/ngxb/alert';

@Component({
  selector: 'app-dismiss-example',
  imports: [BsAlert, BsAlertDismiss],
  template: `
    @if (isShown()) {
      <div
        bsAlert
        class="theme-warning fg-body mb-3"
        (closed)="isShown.set(false); again.focus({ preventScroll: true })"
      >
        <p class="me-auto">Two of your guests have no passport number yet.</p>
        <button type="button" class="btn-close" aria-label="Close" bsAlertDismiss></button>
      </div>
    }
    <button type="button" class="btn-outline theme-secondary" #again (click)="isShown.set(true)">
      Show again
    </button>
  `,
})
export class DismissExample {
  protected readonly isShown = signal(true);
}
