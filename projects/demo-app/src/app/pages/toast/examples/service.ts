import { Component, inject } from '@angular/core';
import { BsToastService } from '@whiteink/ngxb/toast';

@Component({
  selector: 'app-service-example',
  template: `
    <div class="d-flex flex-wrap gap-2">
      <button type="button" class="btn-solid theme-primary" (click)="save()">Save trip</button>
      <button type="button" class="btn-outline theme-secondary" (click)="fail()">
        Fail to save
      </button>
      <button type="button" class="btn-outline theme-secondary" (click)="toasts.clear()">
        Clear all
      </button>
    </div>
  `,
})
export class ServiceExample {
  protected readonly toasts = inject(BsToastService);

  protected save(): void {
    this.toasts.show('Isfahan in spring is saved.');
  }

  protected fail(): void {
    this.toasts.show('There is no connection. Your changes are still on this page.', {
      header: 'Not saved',
      politeness: 'assertive',
      autohide: false,
      toastClass: 'theme-danger',
    });
  }
}
