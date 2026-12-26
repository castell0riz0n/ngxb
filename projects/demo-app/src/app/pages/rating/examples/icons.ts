import { Component, signal } from '@angular/core';
import { BsRating, BsRatingIcon } from '@whiteink/ngxb/rating';

@Component({
  selector: 'app-rating-icons-example',
  imports: [BsRating, BsRatingIcon],
  template: `
    <bs-rating
      class="theme-danger fs-xl"
      max="4"
      aria-label="How much you like it"
      [(value)]="value"
    >
      <svg
        *bsRatingIcon="let index; let fill = fill"
        width="1em"
        height="1em"
        viewBox="0 0 16 16"
        stroke="currentColor"
        [attr.fill]="fill ? 'currentColor' : 'none'"
      >
        <path d="M8 13.5 2.6 8.1a3.3 3.3 0 0 1 4.7-4.7l.7.7.7-.7a3.3 3.3 0 0 1 4.7 4.7z" />
      </svg>
    </bs-rating>
  `,
})
export class IconsExample {
  protected readonly value = signal<number | null>(2);
}
