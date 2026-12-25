import { Component } from '@angular/core';
import { BsCollapse, BsCollapseToggle } from '@whiteink/ngxb/collapse';

@Component({
  selector: 'app-basic-example',
  imports: [BsCollapse, BsCollapseToggle],
  template: `
    <button type="button" class="btn-outline theme-secondary" [bsCollapseToggle]="details">
      {{ details.open() ? 'Less' : 'More' }} about luggage
    </button>
    <div bsCollapse #details="bsCollapse">
      <p class="pt-3 mb-0">
        One suitcase of 20 kg and one small bag are included. Tell us about bicycles and instruments
        when you book.
      </p>
    </div>
  `,
})
export class BasicExample {}
