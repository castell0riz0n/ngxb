import { Component, inject, signal } from '@angular/core';
import { BsCalendarFooter, BsInputDatepicker } from '@whiteink/ngxb/datepicker';
import { DemoSettings } from '../../../core/settings';

@Component({
  selector: 'app-footer-example',
  imports: [BsCalendarFooter, BsInputDatepicker],
  template: `
    <label class="form-label" for="with-footer">Arrival date</label>
    <input
      class="form-control"
      id="with-footer"
      bsDatepicker
      [calendar]="calendar()"
      [footerTemplate]="footer"
      [(value)]="date"
    />
    <ng-template #footer bsCalendarFooter let-picker>
      <div class="d-flex justify-content-between">
        <button type="button" class="btn-text btn-sm theme-primary" (click)="picker.chooseToday()">
          Today
        </button>
        <button type="button" class="btn-text btn-sm theme-secondary" (click)="picker.clear()">
          Clear
        </button>
      </div>
    </ng-template>
  `,
})
export class FooterExample {
  protected readonly calendar = inject(DemoSettings).calendar;
  protected readonly date = signal<string | null>(null);
}
