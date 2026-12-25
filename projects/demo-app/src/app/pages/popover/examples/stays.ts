import { Component } from '@angular/core';
import { BsPopover } from '@whiteink/ngxb/popover';

@Component({
  selector: 'app-stays-example',
  imports: [BsPopover],
  template: `
    <button
      type="button"
      class="btn-outline theme-secondary"
      popoverTitle="Your code"
      bsPopover="TRIP-204. Type it into the field on the other page."
      [autoClose]="false"
    >
      Show the code
    </button>
  `,
})
export class StaysExample {}
