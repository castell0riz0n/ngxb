import { Component, signal } from '@angular/core';
import { BsDrawer, BsDrawerClose, BsDrawerDismiss } from '@whiteink/ngxb/drawer';

@Component({
  selector: 'app-basic-example',
  imports: [BsDrawer, BsDrawerClose, BsDrawerDismiss],
  template: `
    <button type="button" class="btn-solid theme-primary" (click)="open.set(true)">Filters</button>
    <p class="form-text">Showing {{ shown() }} trips.</p>

    <dialog bsDrawer aria-labelledby="basic-title" [(open)]="open" (closed)="shown.set($event)">
      <div class="drawer-header">
        <h3 class="drawer-title" id="basic-title">Filters</h3>
        <button type="button" class="btn-close" aria-label="Close" bsDrawerDismiss></button>
      </div>
      <div class="drawer-body">Which trips would you like to see?</div>
      <div class="drawer-footer">
        <button type="button" class="btn-outline theme-secondary" [bsDrawerClose]="'all'">
          All
        </button>
        <button type="button" class="btn-solid theme-primary" [bsDrawerClose]="'open'">
          Open ones
        </button>
      </div>
    </dialog>
  `,
})
export class BasicExample {
  protected readonly open = signal(false);
  protected readonly shown = signal('all');
}
