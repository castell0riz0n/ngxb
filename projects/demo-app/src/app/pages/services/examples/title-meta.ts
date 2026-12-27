import { Component, DestroyRef, inject, signal } from '@angular/core';
import { BsTitleMetaService } from '@whiteink/ngxb/services';

@Component({
  selector: 'app-title-meta-example',
  template: `
    <button type="button" class="btn-solid theme-primary" (click)="write()">Name this page</button>
    <p class="mt-3 mb-0" role="status">{{ answer() }}</p>
  `,
})
export class TitleMetaExample {
  private readonly page = inject(BsTitleMetaService);
  protected readonly answer = signal('');

  constructor() {
    inject(DestroyRef).onDestroy(() => this.page.set({ description: null, ogTitle: null }));
  }

  protected write(): void {
    this.page.set({
      title: 'Order 4711',
      titleTemplate: '{title} | Harbour',
      description: 'Three crates of oranges, due on Friday.',
      ogTitle: 'Order 4711',
    });
    this.answer.set('Look at the tab of the browser: Order 4711 | Harbour');
  }
}
