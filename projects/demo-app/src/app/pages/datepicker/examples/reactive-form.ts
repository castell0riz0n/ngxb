import { JsonPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { BsDateStruct, BsDayInfo, BsInputDatepicker } from '@whiteink/ngxb/datepicker';
import { DemoSettings } from '../../../core/settings';

@Component({
  selector: 'app-reactive-form-example',
  imports: [BsInputDatepicker, JsonPipe, ReactiveFormsModule],
  template: `
    <label class="form-label" for="reactive">Delivery date</label>
    <input
      class="form-control"
      id="reactive"
      bsDatepicker
      aria-describedby="reactive-error"
      [class.is-invalid]="control.touched && control.invalid"
      [attr.aria-invalid]="control.touched && control.invalid"
      [formControl]="control"
      [calendar]="calendar()"
      minDate="2026-12-10"
      maxDate="2027-01-31"
      [markDisabled]="isFriday"
    />
    <div class="invalid-feedback" id="reactive-error">
      @if (control.hasError('required') && !control.hasError('bsDateInvalid')) {
        Choose a date.
      } @else if (control.hasError('bsDateInvalid')) {
        This is not a date in the calendar on screen.
      } @else if (control.hasError('bsDateMin')) {
        This date is too early.
      } @else if (control.hasError('bsDateMax')) {
        This date is too late.
      } @else if (control.hasError('bsDateDisabled')) {
        We do not deliver on Fridays.
      }
    </div>
    <p class="form-text">
      From 10 December 2026 to 31 January 2027, except Fridays. Value:
      <code>{{ control.value | json }}</code>
    </p>
    <button type="button" class="btn-outline theme-secondary" (click)="control.reset()">
      Reset
    </button>
  `,
})
export class ReactiveFormExample {
  protected readonly calendar = inject(DemoSettings).calendar;
  protected readonly control = new FormControl<string | null>(null, Validators.required);
  protected readonly isFriday = (date: BsDateStruct, { calendar }: BsDayInfo<string>) =>
    calendar.getDayOfWeek(date) === 5;
}
