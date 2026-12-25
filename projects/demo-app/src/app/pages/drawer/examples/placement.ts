import { Component, signal } from '@angular/core';
import { BsDrawer, BsDrawerDismiss, BsDrawerPlacement } from '@whiteink/ngxb/drawer';

@Component({
  selector: 'app-placement-example',
  imports: [BsDrawer, BsDrawerDismiss],
  template: `
    <div class="d-flex flex-wrap gap-2">
      @for (side of sides; track side) {
        <button
          type="button"
          class="btn-outline theme-secondary"
          (click)="placement.set(side); open.set(true)"
        >
          {{ side }}
        </button>
      }
    </div>

    <dialog bsDrawer aria-labelledby="placement-title" [placement]="placement()" [(open)]="open">
      <div class="drawer-header">
        <h3 class="drawer-title" id="placement-title">At the {{ placement() }}</h3>
        <button type="button" class="btn-close" aria-label="Close" bsDrawerDismiss></button>
      </div>
      <div class="drawer-body">On a touch screen, swipe the header to push it back out.</div>
    </dialog>
  `,
})
export class PlacementExample {
  protected readonly sides: BsDrawerPlacement[] = ['start', 'end', 'top', 'bottom'];
  protected readonly placement = signal<BsDrawerPlacement>('start');
  protected readonly open = signal(false);
}
