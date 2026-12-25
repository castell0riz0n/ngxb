import { Component, inject } from '@angular/core';
import { BsToastService } from '@whiteink/ngxb/toast';

@Component({
  selector: 'app-kinds-example',
  template: `
    <div class="d-flex flex-wrap gap-2">
      <button type="button" class="btn-outline theme-success" (click)="booked()">Success</button>
      <button type="button" class="btn-outline theme-info" (click)="platform()">Info</button>
      <button type="button" class="btn-outline theme-warning" (click)="storm()">Warning</button>
      <button type="button" class="btn-outline theme-danger" (click)="failed()">Danger</button>
      <button type="button" class="btn-outline theme-secondary" (click)="removed()">Neutral</button>
      <button type="button" class="btn-solid theme-success" (click)="paid()">Solid</button>
    </div>
  `,
})
export class KindsExample {
  private readonly toasts = inject(BsToastService);

  protected booked(): void {
    this.toasts.show('Two nights in Isfahan are booked.', { variant: 'success', progress: true });
  }

  protected platform(): void {
    this.toasts.show('Your train leaves from platform 3.', { variant: 'info' });
  }

  protected storm(): void {
    this.toasts.show('Take the early bus if you can.', {
      header: 'Storm on Friday',
      variant: 'warning',
    });
  }

  protected failed(): void {
    this.toasts.show('The payment did not go through.', {
      variant: 'danger',
      autohide: false,
      action: { label: 'Retry', run: () => this.paid() },
    });
  }

  protected removed(): void {
    this.toasts.show('Trip removed.', {
      progress: true,
      delay: 10_000,
      action: { label: 'Undo', run: () => this.toasts.show('The trip is back.') },
    });
  }

  protected paid(): void {
    this.toasts.show('Paid.', { variant: 'success', solid: true });
  }
}
