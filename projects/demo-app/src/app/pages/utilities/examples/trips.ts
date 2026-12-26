import { Component, computed, inject, signal } from '@angular/core';
import { BsCopyButton } from '@whiteink/ngxb/copy-button';
import { BsDialogService } from '@whiteink/ngxb/dialog';
import { BsEmptyState } from '@whiteink/ngxb/empty-state';
import { BsCircularProgress } from '@whiteink/ngxb/progress';
import { BsRating } from '@whiteink/ngxb/rating';
import { BsSkeleton } from '@whiteink/ngxb/skeleton';

const TRIPS = [
  { code: 'YZD-2041', city: 'Yazd', packed: 80, stars: 4 as number | null },
  { code: 'LIS-0377', city: 'Lisbon', packed: 35, stars: null },
  { code: 'TBZ-1190', city: 'Tabriz', packed: 100, stars: 4.5 },
];

@Component({
  selector: 'app-utilities-trips-example',
  imports: [BsCircularProgress, BsCopyButton, BsEmptyState, BsRating, BsSkeleton],
  template: `
    <section aria-label="Your trips" [attr.aria-busy]="isLoading()">
      @if (isLoading()) {
        @for (row of [1, 2, 3]; track row) {
          <div class="d-flex align-items-center gap-3 py-3">
            <bs-skeleton shape="circle" width="48" height="48" />
            <bs-skeleton class="flex-grow-1" lines="2" />
          </div>
        }
      } @else {
        <ul class="list-unstyled mb-0">
          @for (trip of trips(); track trip.code) {
            <li class="d-flex flex-wrap align-items-center gap-3 py-3">
              <bs-circular-progress
                [value]="trip.packed"
                [aria-label]="'Packed for ' + trip.city"
              />
              <div class="flex-grow-1">
                <div class="fw-semibold">{{ trip.city }}</div>
                <code>{{ trip.code }}</code>
                <bs-copy-button
                  size="xs"
                  [text]="trip.code"
                  [aria-label]="'Copy the code for ' + trip.city"
                />
              </div>
              <bs-rating step="0.5" [aria-label]="trip.city" [value]="trip.stars" />
              <button
                type="button"
                class="btn-text theme-danger"
                [attr.aria-label]="'Delete ' + trip.city"
                (click)="remove(trip.code, trip.city)"
              >
                Delete
              </button>
            </li>
          } @empty {
            <li>
              <bs-empty-state title="No trips left" description="Load them again to go on.">
                <button
                  bsEmptyActions
                  type="button"
                  class="btn-solid theme-primary"
                  (click)="load()"
                >
                  Load the trips
                </button>
              </bs-empty-state>
            </li>
          }
        </ul>
      }
    </section>
    @if (canReload()) {
      <button type="button" class="btn-outline theme-secondary mt-3" (click)="load()">
        Load again
      </button>
    }
  `,
})
export class TripsExample {
  private readonly dialogs = inject(BsDialogService);
  protected readonly trips = signal(TRIPS);
  protected readonly isLoading = signal(false);
  protected readonly canReload = computed(() => !this.isLoading() && this.trips().length > 0);

  protected load(): void {
    this.isLoading.set(true);
    // As a server would take its time.
    setTimeout(() => {
      this.trips.set(TRIPS);
      this.isLoading.set(false);
    }, 1500);
  }

  protected async remove(code: string, city: string): Promise<void> {
    const isSure = await this.dialogs.confirm({
      title: `Delete ${city}?`,
      message: 'The code can no longer be used.',
      confirmText: 'Delete',
      variant: 'danger',
    });
    if (isSure) this.trips.update((trips) => trips.filter((trip) => trip.code !== code));
  }
}
