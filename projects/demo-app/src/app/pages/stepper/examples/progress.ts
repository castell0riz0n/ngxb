import { Component } from '@angular/core';
import { BsStep, BsStepper } from '@whiteink/ngxb/stepper';

@Component({
  selector: 'app-progress-example',
  imports: [BsStep, BsStepper],
  template: `
    <ol class="stepper" aria-label="Order 4711" bsStepper [active]="1">
      <li class="stepper-item" bsStep>Packed</li>
      <li class="stepper-item" bsStep>On its way</li>
      <li class="stepper-item" bsStep>Delivered</li>
    </ol>
  `,
})
export class ProgressExample {}
