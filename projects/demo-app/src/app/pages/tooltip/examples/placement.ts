import { Component } from '@angular/core';
import type { BsPlacement } from '@whiteink/ngxb';
import { BsTooltip } from '@whiteink/ngxb/tooltip';

@Component({
  selector: 'app-placement-example',
  imports: [BsTooltip],
  template: `
    <div class="d-flex flex-wrap gap-2">
      @for (placement of placements; track placement) {
        <button
          type="button"
          class="btn-outline theme-secondary"
          bsTooltip="Beside the button"
          [placement]="placement"
        >
          {{ placement }}
        </button>
      }
    </div>
  `,
})
export class PlacementExample {
  protected readonly placements: BsPlacement[] = ['top', 'bottom', 'start', 'end'];
}
