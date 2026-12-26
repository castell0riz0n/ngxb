import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { BsProgress } from '@whiteink/ngxb/progress';
import { DemoSettings } from '../../../core/settings';

@Component({
  selector: 'app-progress-basic-example',
  imports: [BsProgress, FormsModule],
  template: `
    <div class="d-grid gap-4">
      <bs-progress aria-label="Photos" [value]="value()" label="end" [locale]="locale()" />
      <bs-progress
        aria-label="Films"
        [value]="value()"
        label="inside"
        variant="success"
        [locale]="locale()"
      />
      <bs-progress
        aria-label="Rooms"
        [value]="rooms()"
        [max]="8"
        label="top"
        striped
        [formatter]="ofRooms"
      />
      <div>
        <label class="form-label" for="how-far">How far it is</label>
        <input class="form-range" id="how-far" type="range" [(ngModel)]="value" />
      </div>
    </div>
  `,
})
export class BasicExample {
  protected readonly locale = inject(DemoSettings).locale;
  protected readonly value = signal(64);
  protected readonly rooms = signal(3);

  protected ofRooms(value: number, max: number): string {
    return `${value} of ${max} rooms are clean`;
  }
}
