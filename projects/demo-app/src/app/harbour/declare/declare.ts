import { Component, inject, signal, viewChild } from '@angular/core';
import { FieldTree, form, FormField, required, validate } from '@angular/forms/signals';
import { Router } from '@angular/router';
import { BsCombobox } from '@whiteink/ngxb/combobox';
import { BsInputDatepicker } from '@whiteink/ngxb/datepicker';
import { BsFileUpload } from '@whiteink/ngxb/file-upload';
import { BsMask } from '@whiteink/ngxb/mask';
import { BsMoney, BsMoneyField } from '@whiteink/ngxb/money-input';
import { BsOtpInput } from '@whiteink/ngxb/otp-input';
import { BsStep, BsStepButton, BsStepper } from '@whiteink/ngxb/stepper';
import { BsTimeField } from '@whiteink/ngxb/time-input';
import { BsToastService } from '@whiteink/ngxb/toast';
import { DemoSettings } from '../../core/settings';
import { ANCHOR, isImo, TODAY } from '../data';
import { Harbour } from '../store';

const CODE = '123456';

/** A ship says that it comes. It then stands in the berth plan, at anchor. */
@Component({
  selector: 'app-harbour-declare',
  imports: [
    BsCombobox,
    BsFileUpload,
    BsInputDatepicker,
    BsMask,
    BsMoneyField,
    BsOtpInput,
    BsStep,
    BsStepButton,
    BsStepper,
    BsTimeField,
    FormField,
  ],
  templateUrl: './declare.html',
  styleUrl: './declare.scss',
})
export class Declare {
  private readonly router = inject(Router);
  private readonly toasts = inject(BsToastService);
  private readonly harbour = inject(Harbour);
  protected readonly settings = inject(DemoSettings);
  private readonly stepper = viewChild.required(BsStepper);

  protected readonly today = TODAY;
  protected readonly steps = ['Ship', 'Visit', 'Signature'];
  protected readonly active = signal(0);
  protected readonly flags = [
    'Denmark',
    'Germany',
    'Greece',
    'Iran',
    'Netherlands',
    'Norway',
    'Portugal',
    'United Kingdom',
  ];

  private readonly model = signal({
    ship: { imo: '', name: '', flag: null as string | null },
    visit: {
      day: null as string | null,
      time: '08:00' as string | null,
      value: { amount: 250_000, currency: 'EUR' } as BsMoney | number | null,
    },
    sign: { papers: [] as File[], code: '' },
  });
  protected readonly fields = form(this.model, ({ ship, visit, sign }) => {
    validate(ship.imo, ({ value }) =>
      isImo(value()) ? null : { kind: 'imo', message: 'This is no IMO number. Check the digits.' },
    );
    required(ship.name, { message: 'Enter the name of the ship.' });
    required(ship.flag, { message: 'Choose a country.' });
    required(visit.day, { message: 'Enter the day.' });
    required(visit.time, { message: 'Enter a time.' });
    validate(sign.code, ({ value }) =>
      value() === CODE ? null : { kind: 'code', message: `The code of this demo is ${CODE}.` },
    );
  });
  protected readonly parts = [this.fields.ship, this.fields.visit, this.fields.sign] as const;

  /** The message of a field that was left with something wrong in it. */
  protected problem(field: FieldTree<unknown>): string {
    const state = field();
    if (!state.touched() || state.valid()) return '';
    return state.errors().find(({ message }) => message)?.message ?? 'We cannot take this.';
  }

  protected next(): void {
    const part = this.parts[this.active()]();
    if (part.invalid()) {
      part.markAsTouched();
      part.errorSummary()[0].fieldTree().focusBoundControl();
    } else if (this.stepper().isLast()) {
      this.finish();
    } else {
      this.stepper().next();
    }
  }

  private finish(): void {
    const { ship, visit } = this.model();
    const start = new Date(`${visit.day}T${visit.time}`);
    const end = new Date(start.getTime() + 24 * 3_600_000);
    this.harbour.calls.update((calls) => [
      ...calls,
      { id: ship.imo, ship: ship.name, berth: ANCHOR, start, end },
    ]);
    this.harbour.call.set(ship.imo);
    this.toasts.show(`${ship.name} is declared. Pull it to a berth.`, { variant: 'success' });
    this.router.navigateByUrl('/harbour/berths');
  }
}
