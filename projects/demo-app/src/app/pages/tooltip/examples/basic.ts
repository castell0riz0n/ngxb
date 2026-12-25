import { Component } from '@angular/core';
import { BsTooltip } from '@whiteink/ngxb/tooltip';

@Component({
  selector: 'app-basic-example',
  imports: [BsTooltip],
  template: `
    <button type="button" class="btn-solid theme-primary" bsTooltip="Saves a copy to your trips">
      Save
    </button>
  `,
})
export class BasicExample {}
