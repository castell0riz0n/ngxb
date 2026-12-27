import { Component, inject, signal } from '@angular/core';
import { BsEventBusService } from '@whiteink/ngxb/services';

declare module '@whiteink/ngxb/services' {
  interface BsEventMap {
    'demo.cart.added': { name: string; count: number };
  }
}

@Component({
  selector: 'app-event-bus-example',
  template: `
    <button type="button" class="btn-solid theme-primary" (click)="add()">Add to the cart</button>
    <p class="mt-3 mb-0" role="status">{{ last() }}</p>
  `,
})
export class EventBusExample {
  private readonly bus = inject(BsEventBusService);
  protected readonly last = signal('The cart is empty.');
  private count = 0;

  constructor() {
    this.bus
      .on('demo.cart.added')
      .subscribe(({ name, count }) => this.last.set(`${count} × ${name}`));
  }

  protected add(): void {
    this.bus.emit('demo.cart.added', { name: 'Orange', count: ++this.count });
  }
}
