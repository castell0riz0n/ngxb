import { Component, computed, signal } from '@angular/core';
import { BsRating } from '@whiteink/ngxb/rating';

@Component({
  selector: 'app-rating-half-example',
  imports: [BsRating],
  template: `
    <div class="d-flex flex-wrap gap-5">
      <div>
        <div class="form-label" id="rating-yours">Yours</div>
        <bs-rating step="0.5" aria-labelledby="rating-yours" [(value)]="own" />
      </div>
      <div>
        <div class="form-label" id="rating-all">Of three guests</div>
        <bs-rating readonly aria-labelledby="rating-all" [value]="average()" />
      </div>
    </div>
  `,
})
export class HalfExample {
  protected readonly own = signal<number | null>(3.5);
  protected readonly average = computed(
    () => Math.round(((4 + 5 + (this.own() ?? 0)) / (this.own() ? 3 : 2)) * 10) / 10,
  );
}
