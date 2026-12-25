import { Component, signal } from '@angular/core';
import { BsTree, BsTreeNode } from '@whiteink/ngxb/tree';

@Component({
  selector: 'app-lazy-example',
  imports: [BsTree, BsTreeNode],
  template: `
    <bs-tree
      aria-label="Archive"
      [nodes]="years"
      [loadChildren]="load"
      [hasChildren]="isYear"
      (loadError)="failed.set($event.node)"
    >
      <ng-template [bsTreeNode]="years" let-node let-loading="loading">
        {{ node }}
        @if (loading) {
          <small class="fg-3">loading</small>
        }
      </ng-template>
    </bs-tree>
    <p class="mt-3 mb-0" role="status">
      @if (failed()) {
        {{ failed() }} could not be loaded. Open it to try again.
      }
    </p>
  `,
})
export class LazyExample {
  protected readonly years = ['2024', '2025', '2026'];
  protected readonly failed = signal('');
  private tries = 0;

  protected readonly isYear = (node: string) => node.length === 4;

  protected readonly load = async (year: string) => {
    this.failed.set('');
    await new Promise((resolve) => setTimeout(resolve, 800));
    if (year === '2026' && !this.tries++) throw new Error('No connection');
    return ['January', 'February', 'March'].map((month) => `${month} ${year}`);
  };
}
