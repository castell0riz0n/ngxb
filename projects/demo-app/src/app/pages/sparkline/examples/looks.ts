import { Component } from '@angular/core';
import { BsSparkline } from '@whiteink/ngxb/sparkline';

@Component({
  selector: 'app-looks-example',
  imports: [BsSparkline],
  template: `
    <div class="d-flex flex-wrap align-items-center gap-4">
      <bs-sparkline
        class="theme-success"
        min="0"
        max="100"
        aria-label="Port side, from 20 to 90 %"
        [values]="[20, 45, null, 70, 90]"
      />
      <bs-sparkline
        class="theme-danger"
        type="bar"
        aria-label="Gains and losses, 3 of 6 days below zero"
        [values]="[4, -2, 3, -5, -1, 6]"
      />
      <bs-sparkline
        style="
          --ngxb-sparkline-color: rebeccapurple;
          --ngxb-sparkline-width: 4px;
          inline-size: 12rem;
          block-size: 3rem;
        "
        aria-label="Between 2 and 9"
        [values]="[2, 9, 4, 7, 3, 8]"
      />
    </div>
  `,
})
export class LooksExample {}
