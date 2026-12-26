import { Component, DestroyRef, inject, signal } from '@angular/core';
import { BsSpinnerService } from '@whiteink/ngxb/spinner';

@Component({
  selector: 'app-spinner-page-example',
  template: `
    <button type="button" class="btn-solid theme-primary" (click)="save()">Save the trip</button>
  `,
})
export class PageExample {
  private readonly spinner = inject(BsSpinnerService);
  private readonly left = signal(3);
  private timer?: ReturnType<typeof setInterval>;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  protected save(): void {
    this.left.set(3);
    this.spinner.show('global', {
      text: () => `Saving. ${this.left()} seconds left`,
      blur: true,
      variant: 'primary',
    });
    this.timer = setInterval(() => {
      this.left.update((left) => left - 1);
      if (!this.left()) this.stop();
    }, 1000);
  }

  private stop(): void {
    if (!this.timer) return;
    clearInterval(this.timer);
    this.timer = undefined;
    this.spinner.hide();
  }
}
