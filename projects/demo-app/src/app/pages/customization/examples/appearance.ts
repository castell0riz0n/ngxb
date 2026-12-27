import { Component, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BsAppearance } from '@whiteink/ngxb';
import { BsAlert } from '@whiteink/ngxb/alert';
import { BsCountdown } from '@whiteink/ngxb/countdown';
import { BsFab } from '@whiteink/ngxb/fab';

@Component({
  selector: 'app-appearance-example',
  imports: [BsAlert, BsCountdown, BsFab, FormsModule],
  template: `
    <label class="mb-3">
      appearance
      <select name="appearance" class="form-control" [(ngModel)]="appearance">
        @for (value of all; track value) {
          <option>{{ value }}</option>
        }
      </select>
    </label>
    <div class="theme-info mb-3" bsAlert role="note" [appearance]="appearance()">
      The gym is closed on Friday.
    </div>
    <bs-countdown
      class="mb-3"
      aria-label="Until it opens"
      layout="cards"
      [duration]="{ hours: 8 }"
      [appearance]="appearance()"
    />
    <div class="corner">
      <button
        type="button"
        class="btn-solid theme-primary"
        bsFab
        scope="container"
        aria-label="Add"
        [appearance]="appearance()"
      >
        <span aria-hidden="true">+</span>
      </button>
    </div>
  `,
  styles: `
    .corner {
      position: relative;
      block-size: 6rem;
    }
  `,
})
export class AppearanceExample {
  protected readonly all: BsAppearance[] = ['default', 'elevated', 'minimal', 'unstyled'];
  protected readonly appearance = signal<BsAppearance>('default');
}
