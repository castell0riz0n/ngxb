import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-stepper-example',
  template: `
    <div class="contains-inline mb-3">
      <ol class="stepper sm:stepper-horizontal">
        @for (step of steps; track step; let i = $index) {
          <li
            class="stepper-item"
            [class.active]="i <= current()"
            [attr.aria-current]="i === current() ? 'step' : null"
          >
            {{ step }}
          </li>
        }
      </ol>
    </div>
    <button
      type="button"
      class="btn-outline theme-secondary me-2"
      [class.disabled]="current() === 0"
      [attr.aria-disabled]="current() === 0"
      (click)="go(-1)"
    >
      Back
    </button>
    <button
      type="button"
      class="btn-solid theme-primary"
      [class.disabled]="current() === steps.length - 1"
      [attr.aria-disabled]="current() === steps.length - 1"
      (click)="go(1)"
    >
      Next
    </button>
  `,
})
export class StepperExample {
  protected readonly steps = ['Dates', 'Room', 'Guests', 'Payment'];
  protected readonly current = signal(1);

  /** The buttons keep the focus at both ends, so they can still be pressed there. */
  protected go(by: number): void {
    this.current.update((step) => Math.min(Math.max(step + by, 0), this.steps.length - 1));
  }
}
