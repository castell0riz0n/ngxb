import { Component } from '@angular/core';
import { BsCircularProgress, BsProgress } from '@whiteink/ngxb/progress';

@Component({
  selector: 'app-progress-unknown-example',
  imports: [BsCircularProgress, BsProgress],
  template: `
    <div class="d-flex align-items-center gap-4">
      <bs-progress class="flex-fill" aria-label="Looking for rooms" [value]="null" />
      <bs-circular-progress aria-label="Looking for flights" [value]="null" />
    </div>
  `,
})
export class UnknownExample {}
