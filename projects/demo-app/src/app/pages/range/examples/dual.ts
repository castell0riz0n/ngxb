import { Component, signal } from '@angular/core';
import { BsDualRange } from '@whiteink/ngxb/range';

@Component({
  selector: 'app-dual-example',
  imports: [BsDualRange],
  template: `
    <p class="form-label mb-5" id="departure">Departure</p>
    <bs-dual-range
      aria-labelledby="departure"
      min="0"
      max="24"
      minGap="2"
      bubble
      [formatter]="formatter"
      [(value)]="hours"
    />
    <p class="mt-3 mb-0">
      Trains from {{ formatter(hours()![0]) }} to {{ formatter(hours()![1]) }}
    </p>
  `,
})
export class DualExample {
  protected readonly hours = signal<readonly [number, number] | null>([8, 14]);
  protected readonly formatter = (hour: number) => `${hour}:00`;
}
