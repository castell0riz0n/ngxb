import { Component } from '@angular/core';
import { BsTooltip } from '@whiteink/ngxb/tooltip';

@Component({
  selector: 'app-disabled-example',
  imports: [BsTooltip],
  template: `
    <span class="d-inline-block" tabindex="0" bsTooltip="Choose a date first">
      <button type="button" class="btn-solid theme-primary" disabled>Book</button>
    </span>
  `,
})
export class DisabledExample {}
