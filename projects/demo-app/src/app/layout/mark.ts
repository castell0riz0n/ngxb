import { Component } from '@angular/core';

/** The sign of the library: a sheet of a tear-off calendar. The same as favicon.svg. */
@Component({
  selector: 'app-mark',
  template: `
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="6" fill="#26339b" />
      <path d="M0 9V6a6 6 0 0 1 6-6h20a6 6 0 0 1 6 6v3z" fill="#d8392b" />
      <path d="M10 26V14l12 12V14" fill="none" stroke="#fff" stroke-width="3.5" />
    </svg>
  `,
  styles: `
    :host,
    svg {
      display: block;
      inline-size: 1.75rem;
      block-size: 1.75rem;
    }
  `,
})
export class Mark {}
