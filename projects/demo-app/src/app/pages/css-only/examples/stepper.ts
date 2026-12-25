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
      [disabled]="current() === 0"
      (click)="current.set(current() - 1)"
    >
      Back
    </button>
    <button
      type="button"
      class="btn-solid theme-primary"
      [disabled]="current() === steps.length - 1"
      (click)="current.set(current() + 1)"
    >
      Next
    </button>
  `,
})
export class StepperExample {
  protected readonly steps = ['Dates', 'Room', 'Guests', 'Payment'];
  protected readonly current = signal(1);
}
