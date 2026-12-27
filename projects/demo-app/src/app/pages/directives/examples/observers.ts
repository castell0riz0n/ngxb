import { Component, signal } from '@angular/core';
import { BsElementSize, BsIntersection, BsResizeObserver } from '@whiteink/ngxb/directives';

@Component({
  selector: 'app-observers-example',
  imports: [BsIntersection, BsResizeObserver],
  template: `
    <div
      #list
      class="list border rounded p-3"
      tabindex="0"
      role="region"
      aria-label="Ferries"
      [throttleTime]="100"
      (bsResizeObserver)="size.set($event)"
    >
      @for (item of items(); track item) {
        <p>Ferry {{ item }}</p>
      }
      @if (items().length < 40) {
        <p class="mb-0" [root]="list" (bsIntersection)="$event.isIntersecting && more()">Loading</p>
      }
    </div>
    <p class="mt-3 mb-0">
      {{ items().length }} ferries are there. The list is {{ size()?.width?.toFixed() }} pixels
      wide: pull its corner.
    </p>
  `,
  styles: `
    .list {
      block-size: 10rem;
      max-inline-size: 100%;
      overflow: auto;
      resize: both;
    }
  `,
})
export class ObserversExample {
  protected readonly items = signal(Array.from({ length: 10 }, (_, index) => index + 1));
  protected readonly size = signal<BsElementSize | null>(null);

  protected more(): void {
    this.items.update((items) => [...items, ...items.slice(0, 10).map((it) => it + items.length)]);
  }
}
