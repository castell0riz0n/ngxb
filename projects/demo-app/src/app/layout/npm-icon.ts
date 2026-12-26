import { Component } from '@angular/core';

/** Bootstrap's icons have none for npm. */
@Component({
  selector: 'app-npm-icon',
  template: `
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path
        fill-rule="evenodd"
        d="M1.8 0h20.4C23.2 0 24 .8 24 1.8v20.4c0 1-.8 1.8-1.8 1.8H1.8C.8 24 0 23.2 0 22.2V1.8C0 .8.8 0 1.8 0zm3.3 5.3v13.9H12V8.8h3.5v10.4H19V5.3z"
      />
    </svg>
  `,
  styles: `
    :host,
    svg {
      display: block;
      inline-size: 1em;
      block-size: 1em;
    }
  `,
})
export class NpmIcon {}
