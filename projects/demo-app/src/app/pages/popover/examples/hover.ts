import { Component } from '@angular/core';
import { BsPopover } from '@whiteink/ngxb/popover';

@Component({
  selector: 'app-hover-example',
  imports: [BsPopover],
  template: `
    <button
      type="button"
      class="btn-text theme-primary"
      triggers="hover focus"
      popoverTitle="Shiraz"
      bsPopover="Four nights, by train, breakfast included."
    >
      Shiraz
    </button>
  `,
})
export class HoverExample {}
