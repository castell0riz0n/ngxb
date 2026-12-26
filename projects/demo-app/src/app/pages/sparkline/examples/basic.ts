import { Component } from '@angular/core';
import { BsSparkline } from '@whiteink/ngxb/sparkline';

@Component({
  selector: 'app-basic-example',
  imports: [BsSparkline],
  template: `
    <p>
      Visitors this week: <strong>132</strong>
      <bs-sparkline class="ms-2" [values]="visitors" aria-label="From 81 on Monday to 132 today" />
    </p>
    <p class="mb-0">
      Letters each day: <strong>4</strong>
      <bs-sparkline
        class="ms-2"
        type="bar"
        [values]="letters"
        aria-label="Between 0 and 9 letters each day"
      />
    </p>
  `,
})
export class BasicExample {
  protected readonly visitors = [81, 94, 90, 118, 109, 125, 132];
  protected readonly letters = [3, 5, 0, 9, 6, 2, 4];
}
