import { Component, inject, signal, TemplateRef } from '@angular/core';
import { BsToastDismiss, BsToastRef, BsToastService } from '@whiteink/ngxb/toast';

@Component({
  selector: 'app-template-example',
  imports: [BsToastDismiss],
  template: `
    <p>Trips: {{ count() }}</p>
    <button
      type="button"
      class="btn-outline theme-secondary"
      [disabled]="!count()"
      (click)="remove(removed)"
    >
      Remove a trip
    </button>
    <ng-template #removed let-toast>
      <div class="d-flex align-items-center">
        <div class="toast-body me-auto">Trip removed.</div>
        <button type="button" class="btn-text theme-primary" (click)="undo(toast)">Undo</button>
        <span class="d-flex me-3">
          <button type="button" class="btn-close" aria-label="Close" bsToastDismiss></button>
        </span>
      </div>
    </ng-template>
  `,
})
export class TemplateExample {
  private readonly toasts = inject(BsToastService);
  protected readonly count = signal(3);

  protected remove(message: TemplateRef<{ $implicit: BsToastRef }>): void {
    this.count.update((count) => count - 1);
    this.toasts.show(message, { delay: 10_000 });
  }

  protected undo(toast: BsToastRef): void {
    this.count.update((count) => count + 1);
    toast.hide();
  }
}
