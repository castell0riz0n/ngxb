import { Component, signal } from '@angular/core';
import { BsButton } from '@whiteink/ngxb/button';

@Component({
  selector: 'app-busy-example',
  imports: [BsButton],
  template: `
    <label class="d-flex gap-2 mb-3">
      <input
        name="isBusy"
        type="checkbox"
        class="check"
        [checked]="isBusy()"
        (change)="isBusy.set(!isBusy())"
      />
      Busy
    </label>
    <div class="d-flex flex-wrap align-items-center gap-2">
      <button class="btn-solid theme-primary btn-sm" bsButton [busy]="isBusy()">Small</button>
      <button class="btn-solid theme-success" bsButton spinner="grow" [busy]="isBusy()">
        Middle
      </button>
      <button class="btn-solid theme-secondary btn-lg" bsButton spinner="dots" [busy]="isBusy()">
        Large
      </button>
      <button
        class="btn-outline theme-primary"
        bsButton
        spinner="bars"
        busyText="Looking for trains"
        iconPosition="end"
        [busy]="isBusy()"
      >
        Search
      </button>
      <button
        class="btn-text theme-primary"
        bsButton
        busyText="Loading"
        [busy]="isBusy()"
        [preserveSize]="false"
      >
        Only as wide as it must be
      </button>
    </div>
  `,
})
export class BusyExample {
  protected readonly isBusy = signal(true);
}
