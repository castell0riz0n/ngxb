import { Component, inject } from '@angular/core';
import { BsToastPlacement, BsToastService } from '@whiteink/ngxb/toast';

@Component({
  selector: 'app-placement-example',
  template: `
    <div class="d-flex flex-wrap gap-2">
      @for (place of places; track place) {
        <button
          type="button"
          class="btn-outline theme-secondary"
          (click)="toasts.show('This is ' + place + '.', { placement: place, variant: 'info' })"
        >
          {{ place }}
        </button>
      }
    </div>
  `,
})
export class PlacementExample {
  protected readonly toasts = inject(BsToastService);
  protected readonly places: BsToastPlacement[] = [
    'top-start',
    'top-center',
    'top-end',
    'bottom-start',
    'bottom-center',
    'bottom-end',
  ];
}
