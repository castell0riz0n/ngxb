import { Component, signal } from '@angular/core';
import { BsDrawer, BsDrawerDismiss } from '@whiteink/ngxb/drawer';

@Component({
  selector: 'app-beside-example',
  imports: [BsDrawer, BsDrawerDismiss],
  template: `
    <button type="button" class="btn-solid theme-primary" (click)="open.set(!open())">
      {{ open() ? 'Hide' : 'Show' }} the notes
    </button>

    <dialog
      bsDrawer
      scroll
      backdrop="false"
      placement="end"
      aria-labelledby="beside-title"
      [(open)]="open"
    >
      <div class="drawer-header">
        <h3 class="drawer-title" id="beside-title">Notes</h3>
        <button type="button" class="btn-close" aria-label="Close" bsDrawerDismiss></button>
      </div>
      <div class="drawer-body">You can scroll and use the page while this is open.</div>
    </dialog>
  `,
})
export class BesideExample {
  protected readonly open = signal(false);
}
