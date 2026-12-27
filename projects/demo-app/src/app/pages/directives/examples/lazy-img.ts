import { Component, signal } from '@angular/core';
import { BsLazyImg } from '@whiteink/ngxb/directives';

const draw = (color: string, shape: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 90"><path fill="${color}" d="M0 0h160v90H0z"/>${shape}</svg>`,
  )}`;

@Component({
  selector: 'app-lazy-img-example',
  imports: [BsLazyImg],
  template: `
    <div class="d-flex flex-wrap gap-3 mb-3">
      <button type="button" class="btn-solid theme-primary" (click)="address.set(sail)">
        A picture
      </button>
      <button type="button" class="btn-outline theme-secondary" (click)="address.set(broken)">
        One that is broken
      </button>
    </div>
    <img
      #picture="bsLazyImg"
      class="rounded"
      width="320"
      height="180"
      alt="A sail on the sea"
      [bsLazyImg]="address()"
      [placeholder]="gray"
      [fallback]="fallback"
      [fadeTime]="600"
    />
    <p class="mt-3 mb-0" role="status">{{ picture.status() }}</p>
  `,
})
export class LazyImgExample {
  protected readonly sail = draw(
    '#1b6ec2',
    '<path fill="#fff" d="M80 15v50H45zM86 30l25 35H86z"/>',
  );
  protected readonly gray = draw('#ccc', '');
  protected readonly fallback = draw(
    '#ddd',
    '<path stroke="#555" stroke-width="4" d="M65 30l30 30M95 30L65 60"/>',
  );
  /** No picture, but nothing that the browser would write into its console either. */
  protected readonly broken = 'data:image/png,broken';
  protected readonly address = signal(this.sail);
}
