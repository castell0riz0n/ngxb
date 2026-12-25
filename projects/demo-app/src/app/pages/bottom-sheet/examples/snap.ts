import { Component, signal } from '@angular/core';
import {
  BsBottomSheet,
  BsBottomSheetDismiss,
  BsBottomSheetSnap,
} from '@whiteink/ngxb/bottom-sheet';

@Component({
  selector: 'app-snap-example',
  imports: [BsBottomSheet, BsBottomSheetDismiss],
  template: `
    @for (value of snaps; track value) {
      <button type="button" class="btn-outline me-2" (click)="show(value)">{{ value }}</button>
    }

    <dialog bsBottomSheet aria-labelledby="snap-title" [snap]="snap()" [(open)]="open">
      <div class="drawer-header">
        <h3 class="drawer-title" id="snap-title">Stops</h3>
        <button type="button" class="btn-close" aria-label="Close" bsBottomSheetDismiss></button>
      </div>
      <div class="drawer-body">
        <ol class="mb-0">
          @for (stop of stops; track stop) {
            <li class="py-2">{{ stop }}</li>
          }
        </ol>
      </div>
    </dialog>
  `,
})
export class SnapExample {
  protected readonly snaps: BsBottomSheetSnap[] = ['auto', 'half', 'full'];
  protected readonly stops = ['Lisbon', 'Santarém', 'Coimbra', 'Aveiro', 'Porto', 'Braga'];
  protected readonly snap = signal<BsBottomSheetSnap>('auto');
  protected readonly open = signal(false);

  protected show(snap: BsBottomSheetSnap): void {
    this.snap.set(snap);
    this.open.set(true);
  }
}
