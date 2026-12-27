import { Component, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BsAppearance, provideBsScopedConfig } from '@whiteink/ngxb';
import { BsCountdown } from '@whiteink/ngxb/countdown';

/** Any component can have settings for all that is inside. */
@Component({
  selector: 'app-exam-area',
  imports: [BsCountdown],
  template: `
    <div class="mb-3"><bs-countdown aria-label="Exam" [duration]="{ hours: 1 }" /></div>
    <bs-countdown aria-label="Break" [duration]="{ minutes: 10 }" [appearance]="appearance()" />
  `,
  providers: [provideBsScopedConfig({ countdown: { layout: 'cards', appearance: 'elevated' } })],
})
export class ExamArea {
  readonly appearance = input<BsAppearance>();
}

@Component({
  selector: 'app-precedence-example',
  imports: [BsCountdown, ExamArea, FormsModule],
  template: `
    <h4 class="fs-md">Settings of the app</h4>
    <bs-countdown aria-label="Lesson" [duration]="{ hours: 1 }" />

    <h4 class="fs-md mt-4">Settings of a component, and an input on the second</h4>
    <app-exam-area [appearance]="own() || undefined" />

    <label class="d-block mt-4">
      appearance of the second
      <select name="own" class="form-control" [(ngModel)]="own">
        <option value="">none, so the nearest settings</option>
        <option>default</option>
        <option>minimal</option>
        <option>unstyled</option>
      </select>
    </label>
  `,
})
export class PrecedenceExample {
  protected readonly own = signal<BsAppearance | ''>('minimal');
}
