import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-toggler-example',
  template: `
    <button
      type="button"
      class="btn-outline theme-secondary mb-3"
      [attr.aria-pressed]="marked()"
      (click)="marked.set(!marked())"
    >
      Mark as important
    </button>
    <p class="p-3 border rounded mb-0" [class.bg-subtle-warning]="marked()">
      Breakfast is until 10:00.
    </p>
  `,
})
export class TogglerExample {
  protected readonly marked = signal(false);
}
