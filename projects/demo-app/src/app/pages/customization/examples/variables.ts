import { Component } from '@angular/core';
import { BsCountdown } from '@whiteink/ngxb/countdown';
import { BsFab } from '@whiteink/ngxb/fab';

@Component({
  selector: 'app-variables-example',
  imports: [BsCountdown, BsFab],
  template: `
    <div class="brand">
      <bs-countdown aria-label="Sale" layout="cards" [duration]="{ hours: 5 }" />
      <button
        type="button"
        class="btn-solid theme-primary"
        bsFab
        scope="container"
        aria-label="Buy"
      >
        <span aria-hidden="true">+</span>
      </button>
    </div>
  `,
  styles: `
    .brand {
      --ngxb-countdown-card-bg: var(--bs-primary-bg-subtle);
      --ngxb-countdown-card-border-color: var(--bs-primary-border);
      --ngxb-countdown-card-radius: 1.5rem;
      --ngxb-countdown-number-size: 2.25rem;
      --ngxb-fab-radius: 1rem;
      --ngxb-fab-size: 3rem;
      --ngxb-fab-offset: 0px;
      position: relative;
      inline-size: 100%;
      padding-block-end: 4rem;
    }
  `,
})
export class VariablesExample {}
