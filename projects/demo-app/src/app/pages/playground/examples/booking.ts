import { JsonPipe } from '@angular/common';
import { Component, computed, Directive, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  BsCalendarGregorian,
  BsDateAdapter,
  BsDateNativeAdapter,
  BsDateStruct,
  BsDateStructAdapter,
  BsInputDatepicker,
} from '@whiteink/ngxb/datepicker';
import { BsMoney, BsMoneyField } from '@whiteink/ngxb/money-input';
import { BsNumberField } from '@whiteink/ngxb/number-input';
import { BsOtpInput } from '@whiteink/ngxb/otp-input';
import { BsPasswordInput, BsPasswordToggle } from '@whiteink/ngxb/password-input';
import { BsDualRange } from '@whiteink/ngxb/range';
import { BsSelect } from '@whiteink/ngxb/select';
import { BsStep, BsStepButton, BsStepper } from '@whiteink/ngxb/stepper';
import { BsStrength } from '@whiteink/ngxb/strength';

/** The dates of the fields in it are `Date` objects. */
@Directive({
  selector: '[appNativeDates]',
  providers: [{ provide: BsDateAdapter, useClass: BsDateNativeAdapter }],
})
export class NativeDates {}

/** The dates of the fields in it are `{ year, month, day }`. */
@Directive({
  selector: '[appStructDates]',
  providers: [
    { provide: BsDateAdapter, useFactory: () => new BsDateStructAdapter(BsCalendarGregorian) },
  ],
})
export class StructDates {}

@Component({
  selector: 'app-booking-example',
  imports: [
    BsDualRange,
    BsInputDatepicker,
    BsMoneyField,
    BsNumberField,
    BsOtpInput,
    BsPasswordInput,
    BsPasswordToggle,
    BsSelect,
    BsStep,
    BsStepButton,
    BsStepper,
    BsStrength,
    JsonPipe,
    NativeDates,
    ReactiveFormsModule,
    StructDates,
  ],
  template: `
    <label class="form-label" for="locale">Numbers and direction of this form</label>
    <bs-select
      inputId="locale"
      [options]="locales"
      [optionLabel]="getName"
      [optionValue]="getId"
      [(value)]="locale"
    />

    <form class="mt-4" [formGroup]="form" [dir]="dir()" (submit)="$event.preventDefault()">
      <div class="contains-inline">
        <ol
          class="stepper sm:stepper-horizontal mb-4"
          aria-label="Booking"
          bsStepper
          #stepper="bsStepper"
          linear
          [(active)]="active"
        >
          <li class="stepper-item" bsStep [valid]="isTripValid()">
            <button bsStepButton>Trip</button>
          </li>
          <li class="stepper-item" bsStep [valid]="isPriceValid()">
            <button bsStepButton>Price</button>
          </li>
          <li class="stepper-item" bsStep><button bsStepButton>Account</button></li>
        </ol>
      </div>

      @switch (active()) {
        @case (0) {
          <ng-container formGroupName="trip">
            <div appStructDates>
              <label class="form-label" for="from">From</label>
              <input id="from" class="form-control" bsDatepicker formControlName="from" />
            </div>
            <div class="mt-3" appNativeDates>
              <label class="form-label" for="to">To</label>
              <input id="to" class="form-control" bsDatepicker formControlName="to" />
            </div>
            <label class="form-label mt-3" for="guests">Guests, 1 to 1,500</label>
            <bs-number-input
              inputId="guests"
              showSteppers
              [allowDecimal]="false"
              min="1"
              max="1500"
              [locale]="locale()!"
              formControlName="guests"
              [showInvalid]="form.controls.trip.controls.guests.invalid"
            />
          </ng-container>
        }
        @case (1) {
          <ng-container formGroupName="price">
            <label class="form-label" for="budget">Budget</label>
            <bs-money-input
              inputId="budget"
              [currencies]="['EUR', 'USD', 'IRR', 'IRT', 'SAR']"
              [currencyDisplay]="byCode() ? 'code' : 'symbol'"
              [locale]="locale()!"
              formControlName="budget"
            />
            <div class="form-field mt-2">
              <input
                type="checkbox"
                class="check"
                id="by-code"
                [checked]="byCode()"
                (change)="byCode.set(!byCode())"
              />
              <label for="by-code">Letters in place of the symbol</label>
            </div>
            <p class="form-label mt-3 mb-5" id="stars">Stars of the hotel</p>
            <bs-dual-range
              aria-labelledby="stars"
              min="1"
              max="5"
              bubble
              [formatter]="formatter()"
              formControlName="stars"
            />
          </ng-container>
        }
        @default {
          <ng-container formGroupName="account">
            <label class="form-label" for="new-password">Password</label>
            <div class="form-control form-adorn">
              <input
                id="new-password"
                class="form-ghost"
                autocomplete="new-password"
                bsPasswordInput
                #password="bsPasswordInput"
                formControlName="password"
              />
              <button class="btn-text btn-sm" [bsPasswordToggle]="password">
                {{ password.visible() ? 'Hide' : 'Show' }}
              </button>
            </div>
            <div class="strength-bar mt-2" [bsStrength]="value().account?.password"></div>
            <label class="form-label mt-3" for="otp">Code from the message</label>
            <div class="otp">
              <input id="otp" bsOtpInput maxlength="6" formControlName="code" />
            </div>
          </ng-container>
        }
      }

      <div class="d-flex gap-2 mt-4">
        <button
          type="button"
          class="btn-outline theme-secondary"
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
      </div>
    </form>

    <h3 class="h6 mt-4">What the form holds</h3>
    <pre class="mb-0" dir="ltr" tabindex="0" aria-label="Value of the form">{{
      value() | json
    }}</pre>
    <p class="form-text mb-0">
      “to” is
      {{
        value().trip?.to
          ? 'a Date, which JSON writes as a text in UTC, so the day can differ'
          : 'empty'
      }}.
    </p>
  `,
})
export class BookingExample {
  protected readonly locales = [
    { id: 'en-US', name: 'English' },
    { id: 'de-DE', name: 'German' },
    { id: 'fa-IR', name: 'Persian' },
    { id: 'ar-SA', name: 'Arabic' },
  ];
  protected readonly getName = ({ name }: { name: string }) => name;
  protected readonly getId = ({ id }: { id: string }) => id;
  protected readonly locale = signal<string | null>('en-US');
  protected readonly dir = computed(() => (/^(fa|ar)/.test(this.locale()!) ? 'rtl' : 'ltr'));
  protected readonly formatter = computed(() => {
    const format = new Intl.NumberFormat(this.locale()!);
    return (value: number) => format.format(value);
  });

  protected readonly active = signal(0);
  protected readonly byCode = signal(false);

  private readonly builder = inject(FormBuilder);
  protected readonly form = this.builder.group({
    trip: this.builder.group({
      from: [{ year: 2027, month: 3, day: 21 } as BsDateStruct | null, Validators.required],
      to: [new Date(2027, 2, 28) as Date | null, Validators.required],
      guests: [1250 as number | null, Validators.required],
    }),
    price: this.builder.group({
      budget: [{ amount: 1250.5, currency: 'EUR' } as BsMoney | null, Validators.required],
      stars: [[3, 5] as readonly [number, number] | null],
    }),
    account: this.builder.group({ password: '', code: '' }),
  });
  protected readonly value = toSignal(this.form.valueChanges, { initialValue: this.form.value });
  // The status changes together with the value.
  protected readonly isTripValid = computed(() => (this.value(), this.form.controls.trip.valid));
  protected readonly isPriceValid = computed(() => (this.value(), this.form.controls.price.valid));
}
