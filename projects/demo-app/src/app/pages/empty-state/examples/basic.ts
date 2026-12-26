import { Component, signal } from '@angular/core';
import { BsEmptyState } from '@whiteink/ngxb/empty-state';

@Component({
  selector: 'app-empty-state-basic-example',
  imports: [BsEmptyState],
  template: `
    @if (trips().length) {
      <ul>
        @for (trip of trips(); track trip) {
          <li>{{ trip }}</li>
        }
      </ul>
      <button type="button" class="btn-outline theme-secondary" (click)="trips.set([])">
        Remove all
      </button>
    } @else {
      <bs-empty-state title="No trips yet" description="Plan one, and it stands here.">
        <svg
          bsEmptyIcon
          width="1em"
          height="1em"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
        >
          <path d="M2 5.5h12v8H2zM5.5 5.5v-3h5v3M2 9h12" stroke-linejoin="round" />
        </svg>
        <ng-container ngProjectAs="[bsEmptyActions]">
          <button type="button" class="btn-solid theme-primary" (click)="plan()">
            Plan a trip
          </button>
          <button type="button" class="btn-outline theme-secondary" (click)="trips.set(examples)">
            Show examples
          </button>
        </ng-container>
      </bs-empty-state>
    }
  `,
})
export class BasicExample {
  protected readonly trips = signal<string[]>([]);
  protected readonly examples = ['A week in Lisbon', 'Two nights in Yazd'];

  protected plan(): void {
    this.trips.set(['Three nights in Shiraz']);
  }
}
