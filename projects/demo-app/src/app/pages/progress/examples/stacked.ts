import { Component } from '@angular/core';
import { BsProgress, BsProgressStacked } from '@whiteink/ngxb/progress';

@Component({
  selector: 'app-progress-stacked-example',
  imports: [BsProgress, BsProgressStacked],
  template: `
    <bs-progress-stacked>
      <bs-progress aria-label="Photos" [value]="35" label="inside" />
      <bs-progress aria-label="Films" [value]="25" label="inside" variant="success" />
      <bs-progress aria-label="Mail" [value]="10" label="inside" variant="danger" />
    </bs-progress-stacked>
  `,
})
export class StackedExample {}
