import { Component, signal } from '@angular/core';
import { BsStep, BsStepButton, BsStepper } from '@whiteink/ngxb/stepper';

@Component({
  selector: 'app-basic-example',
  imports: [BsStep, BsStepButton, BsStepper],
  template: `
    <div class="contains-inline">
      <ol
        class="stepper sm:stepper-horizontal"
        aria-label="Booking"
        bsStepper
        #stepper="bsStepper"
        linear
        [(active)]="active"
      >
        <li class="stepper-item" bsStep><button bsStepButton>Train</button></li>
        <li class="stepper-item" bsStep [valid]="agreed()">
          <button bsStepButton>Terms</button>
        </li>
        <li class="stepper-item" bsStep><button bsStepButton>Payment</button></li>
      </ol>
    </div>
    <div class="my-3">
      @switch (active()) {
        @case (0) {
          <p class="mb-0">The 09:40 to Hamburg.</p>
        }
        @case (1) {
          <div class="form-field">
            <input
              type="checkbox"
              class="check"
              id="agreed"
              [checked]="agreed()"
              (change)="agreed.set(!agreed())"
            />
            <label for="agreed">I have read the terms</label>
          </div>
        }
        @default {
          <p class="mb-0">Pay on the train.</p>
        }
      }
    </div>
    <button
      type="button"
      class="btn-outline theme-secondary me-2"
      [class.disabled]="stepper.isFirst()"
      [attr.aria-disabled]="stepper.isFirst()"
      (click)="stepper.previous()"
    >
      Back
    </button>
    <button
      type="button"
      class="btn-solid theme-primary"
      [class.disabled]="!stepper.canGoTo(active() + 1)"
      [attr.aria-disabled]="!stepper.canGoTo(active() + 1)"
      (click)="stepper.next()"
    >
      Next
    </button>
  `,
})
export class BasicExample {
  protected readonly active = signal(0);
  protected readonly agreed = signal(false);
}
