import { Component, input } from '@angular/core';

export type BsSpinnerType = 'border' | 'grow' | 'dots' | 'bars';

/** Only what turns or hops, as large as the text around it. */
@Component({
  selector: 'bs-spinner-sign',
  template: `
    @switch (type()) {
      @case ('border') {
        <span class="spinner-border"></span>
      }
      @case ('grow') {
        <span class="spinner-grow"></span>
      }
      @default {
        <span [class]="type()"><i></i><i></i><i></i></span>
      }
    }
  `,
  host: { 'aria-hidden': 'true' },
  styles: `
    :host {
      display: flex;
    }
    .dots,
    .bars {
      display: flex;
      gap: 0.15em;
      align-items: center;
      block-size: 1em;
    }
    i {
      inline-size: 0.25em;
      block-size: 0.25em;
      background: currentcolor;
      border-radius: 50%;
      animation: hop 1s ease-in-out infinite;
      forced-color-adjust: none;
    }
    .bars i {
      inline-size: 0.2em;
      block-size: 1em;
      border-radius: 0.1em;
      animation-name: stretch;
    }
    i:nth-child(2) {
      animation-delay: 0.15s;
    }
    i:nth-child(3) {
      animation-delay: 0.3s;
    }
    @keyframes hop {
      0%,
      60%,
      100% {
        transform: none;
      }
      30% {
        transform: translateY(-0.3em);
      }
    }
    @keyframes stretch {
      0%,
      60%,
      100% {
        transform: scaleY(0.4);
      }
      30% {
        transform: none;
      }
    }
    @keyframes fade {
      0%,
      60%,
      100% {
        opacity: 0.35;
      }
      30% {
        opacity: 1;
      }
    }
    @media (prefers-reduced-motion: reduce) {
      .dots i,
      .bars i {
        animation-name: fade;
        animation-duration: 2s;
      }
    }
    @media (forced-colors: active) {
      i {
        background: CanvasText;
      }
    }
  `,
})
export class ɵSpinnerSign {
  readonly type = input<BsSpinnerType>('border');
}
