import {
  Component,
  createEnvironmentInjector,
  DestroyRef,
  EnvironmentInjector,
  inject,
} from '@angular/core';
import { provideBsConfig } from '@whiteink/ngxb';
import { BsToastService } from '@whiteink/ngxb/toast';

@Component({
  selector: 'app-pile-example',
  template: `
    <div class="d-flex flex-wrap gap-2">
      <button type="button" class="btn-solid theme-primary" (click)="add()">Add to the pile</button>
      <button type="button" class="btn-outline theme-secondary" (click)="toasts.clear()">
        Clear the pile
      </button>
    </div>
  `,
})
export class PileExample {
  // An app has these settings in its app.config.ts. Here they are for one example only.
  private readonly injector = createEnvironmentInjector(
    [
      provideBsConfig({ toast: { stack: true, maxVisible: 3, placement: 'top-end' } }),
      BsToastService,
    ],
    inject(EnvironmentInjector),
  );
  protected readonly toasts = this.injector.get(BsToastService);
  private count = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.injector.destroy());
  }

  protected add(): void {
    this.toasts.show(`Message ${++this.count}`, { autohide: false, variant: 'info' });
  }
}
