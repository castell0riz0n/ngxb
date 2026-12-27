import { Component, signal } from '@angular/core';
import { BsDebounceClick, BsLongPress } from '@whiteink/ngxb/directives';

@Component({
  selector: 'app-clicks-example',
  imports: [BsDebounceClick, BsLongPress],
  template: `
    <div class="d-flex flex-wrap gap-3">
      <button
        type="button"
        class="btn-solid theme-primary"
        bsDebounceClick
        [debounceTime]="500"
        (click)="orders.set(orders() + 1)"
      >
        Order (click fast)
      </button>
      <button
        type="button"
        class="btn-outline theme-secondary"
        (bsLongPress)="last.set('Held')"
        (click)="last.set('Clicked')"
      >
        Hold me
      </button>
    </div>
    <p class="mt-3 mb-0" role="status">Orders: {{ orders() }}. {{ last() }}</p>
  `,
})
export class ClicksExample {
  protected readonly orders = signal(0);
  protected readonly last = signal('');
}
