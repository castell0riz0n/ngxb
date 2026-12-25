import { Component } from '@angular/core';
import { BsPopover } from '@whiteink/ngxb/popover';

@Component({
  selector: 'app-basic-example',
  imports: [BsPopover],
  template: `
    <button
      type="button"
      class="btn-solid theme-primary"
      popoverTitle="Free cancellation"
      bsPopover="Until two days before you leave. After that, half of the price is kept."
    >
      What if I cancel?
    </button>
  `,
})
export class BasicExample {}
