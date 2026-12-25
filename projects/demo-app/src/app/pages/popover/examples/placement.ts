import { Component } from '@angular/core';
import type { BsPlacement } from '@whiteink/ngxb';
import { BsPopover } from '@whiteink/ngxb/popover';

@Component({
  selector: 'app-placement-example',
  imports: [BsPopover],
  template: `
    <div class="d-flex flex-wrap gap-2">
      @for (placement of placements; track placement) {
        <button
          type="button"
          class="btn-outline theme-secondary"
          bsPopover="Beside the button"
          [placement]="placement"
        >
          {{ placement }}
        </button>
      }
    </div>
  `,
})
export class PlacementExample {
  protected readonly placements: BsPlacement[] = ['end', 'top', 'bottom', 'start'];
}
