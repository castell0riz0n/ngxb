import { Component, computed, signal } from '@angular/core';
import { BsToolbar, BsToolbarWidget } from '@whiteink/ngxb/toolbar';

@Component({
  selector: 'app-disabled-example',
  imports: [BsToolbar, BsToolbarWidget],
  template: `
    <div bsToolbar aria-label="Seats">
      <button
        class="btn-outline theme-secondary"
        bsToolbarWidget
        [disabled]="isLowest()"
        (click)="change(-1)"
      >
        One less
      </button>
      <button class="btn-outline theme-secondary" bsToolbarWidget (click)="change(1)">
        One more
      </button>
    </div>
    <p class="mt-3 mb-0">Seats: {{ seats() }}</p>
  `,
})
export class DisabledExample {
  protected readonly seats = signal(2);
  protected readonly isLowest = computed(() => this.seats() === 1);

  protected change(by: number): void {
    this.seats.update((seats) => seats + by);
  }
}
