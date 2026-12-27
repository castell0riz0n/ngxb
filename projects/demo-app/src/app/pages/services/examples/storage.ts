import { Component, inject } from '@angular/core';
import { BsStorageService } from '@whiteink/ngxb/services';

@Component({
  selector: 'app-storage-example',
  template: `
    <div class="d-flex flex-wrap align-items-center gap-3">
      <button type="button" class="btn-solid theme-primary" (click)="add()">Add one</button>
      <button
        type="button"
        class="btn-outline theme-secondary"
        (click)="storage.remove('demo-cart')"
      >
        Empty it
      </button>
      <button type="button" class="btn-outline theme-secondary" (click)="keep()">
        Keep a code for five seconds
      </button>
    </div>
    <p class="mt-3 mb-0" role="status">
      In the cart: {{ cart().count }}. Code: {{ code() ?? 'none' }}
    </p>
  `,
})
export class StorageExample {
  protected readonly storage = inject(BsStorageService);
  protected readonly cart = this.storage.watch('demo-cart', { count: 0 });
  protected readonly code = this.storage.watch<string | null>('demo-code', null);

  protected add(): void {
    this.storage.set('demo-cart', { count: this.cart().count + 1 });
  }

  protected keep(): void {
    this.storage.set('demo-code', 'K7-204', { ttlMs: 5000 });
  }
}
