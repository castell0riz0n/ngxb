import { Component, computed, inject, signal, viewChild } from '@angular/core';
import {
  FieldTree,
  form,
  FormField,
  max,
  maxLength,
  min,
  pattern,
  required,
  validate,
} from '@angular/forms/signals';
import { Router } from '@angular/router';
import { BsCountdown } from '@whiteink/ngxb/countdown';
import { BsAutocomplete } from '@whiteink/ngxb/autocomplete';
import { BsCombobox } from '@whiteink/ngxb/combobox';
import { BsInputDatepicker } from '@whiteink/ngxb/datepicker';
import { BsTrim } from '@whiteink/ngxb/directives';
import { BsBankNumberPipe, bsFakeSheba, bsIsSheba, BsPersianText } from '@whiteink/ngxb/persian';
import { BsFileUpload, BsUploadEvent, BsUploadFile, BsUploadFn } from '@whiteink/ngxb/file-upload';
import { BsMarkdownEditor } from '@whiteink/ngxb/markdown';
import { BsMask } from '@whiteink/ngxb/mask';
import { BsMoney, BsMoneyField } from '@whiteink/ngxb/money-input';
import { BsNumberField } from '@whiteink/ngxb/number-input';
import { BsOtpInput } from '@whiteink/ngxb/otp-input';
import {
  BsPasswordInput,
  BsPasswordRule,
  BsPasswordRules,
  BsPasswordToggle,
} from '@whiteink/ngxb/password-input';
import { BsSortable, BsSortableHandle, BsSortableItem } from '@whiteink/ngxb/sortable';
import { BsStep, BsStepButton, BsStepper } from '@whiteink/ngxb/stepper';
import { BsStrength } from '@whiteink/ngxb/strength';
import { BsTagsInput } from '@whiteink/ngxb/tags-input';
import { BsTimeField } from '@whiteink/ngxb/time-input';
import { BsToastService } from '@whiteink/ngxb/toast';
import { concatMap, delay, endWith, from, of } from 'rxjs';
import { DemoSettings } from '../../core/settings';
import { CLUBS, TODAY } from '../data';
import { School } from '../store';

const CODE = '123456';

/** Takes a new student in four steps. They stand in the list of students afterwards. */
@Component({
  selector: 'app-school-enrol',
  imports: [
    BsCountdown,
    BsAutocomplete,
    BsBankNumberPipe,
    BsCombobox,
    BsFileUpload,
    BsInputDatepicker,
    BsMarkdownEditor,
    BsMask,
    BsMoneyField,
    BsNumberField,
    BsOtpInput,
    BsPasswordInput,
    BsPasswordRules,
    BsPasswordToggle,
    BsPersianText,
    BsSortable,
    BsSortableHandle,
    BsSortableItem,
    BsStep,
    BsStepButton,
    BsStepper,
    BsStrength,
    BsTagsInput,
    BsTimeField,
    BsTrim,
    FormField,
  ],
  templateUrl: './enrol.html',
  styleUrl: './enrol.scss',
})
export class Enrol {
  private readonly router = inject(Router);
  private readonly toasts = inject(BsToastService);
  private readonly school = inject(School);
  protected readonly settings = inject(DemoSettings);
  private readonly stepper = viewChild.required(BsStepper);

  protected readonly steps = ['Child', 'Guardian', 'Fees and papers', 'Account'];
  protected readonly active = signal(0);
  protected readonly today = TODAY;
  protected readonly cities = ['Amsterdam', 'Haifa', 'Isfahan', 'London', 'Shiraz', 'Tehran'];
  protected readonly schools = [
    'Hill Lane School',
    'Riverside School',
    'St Clare’s',
    'Taught at home',
  ];
  protected readonly exampleSheba = bsFakeSheba(1405);
  protected readonly allergies = ['Eggs', 'Milk', 'Nuts', 'Pollen', 'Wheat'];
  protected readonly rules: BsPasswordRule[] = [
    { label: 'At least 12 characters', test: (password) => password.length >= 12 },
    { label: 'A digit', test: (password) => /\p{Nd}/u.test(password) },
  ];

  /** Not in the form: every order of them is right. */
  protected readonly clubs = signal<readonly string[]>(CLUBS);

  private readonly model = signal({
    child: {
      name: '',
      born: null as string | null,
      city: null as string | null,
      previous: '',
      allergies: [] as string[],
      note: '',
    },
    guardian: { name: '', phone: '', email: '', call: '16:30' as string | null },
    fees: {
      siblings: 0 as number | null,
      gift: { amount: 20, currency: 'EUR' } as BsMoney | number | null,
      sheba: '',
      papers: [] as BsUploadFile[],
    },
    account: { password: '', code: '' },
  });
  protected readonly fields = form(this.model, ({ child, guardian, fees, account }) => {
    required(child.name, { message: 'Enter the name of the child.' });
    required(child.born, { message: 'Enter the date of birth.' });
    required(child.city, { message: 'Choose a city.' });
    maxLength(child.note, 500, { message: 'Write 500 characters at most.' });
    required(guardian.name, { message: 'Enter your name.' });
    required(guardian.phone, { message: 'Enter a telephone number.' });
    // The mask keeps only the digits.
    pattern(guardian.phone, /^\d{12}$/, { message: 'The number has 12 digits.' });
    required(guardian.email, { message: 'Enter an e-mail address.' });
    pattern(guardian.email, /^\S+@\S+\.\S+$/, {
      message: 'An e-mail address looks like name@example.com.',
    });
    required(fees.siblings, { message: 'Enter a number, or 0.' });
    min(fees.siblings, 0);
    max(fees.siblings, 9, { message: 'Enter at most 9.' });
    validate(fees.sheba, ({ value }) =>
      !value() || bsIsSheba(value())
        ? null
        : { kind: 'sheba', message: 'One of the signs is not right.' },
    );
    validate(account.password, ({ value }) =>
      this.rules.every(({ test }) => test(value()))
        ? null
        : { kind: 'rules', message: 'The password has to follow both rules.' },
    );
    validate(account.code, ({ value }) =>
      value() === CODE ? null : { kind: 'code', message: `The code of this demo is ${CODE}.` },
    );
  });
  protected readonly parts = [
    this.fields.child,
    this.fields.guardian,
    this.fields.fees,
    this.fields.account,
  ] as const;
  /** 5 % less for every sister or brother at the school, up to 20 %. */
  protected readonly discount = computed(() => Math.min(20, 5 * (this.model().fees.siblings ?? 0)));

  /** There is no server here, so it only acts as one. */
  protected readonly send: BsUploadFn<string> = ({ name, size }) =>
    from([0.25, 0.5, 0.75, 1]).pipe(
      concatMap((part) =>
        of<BsUploadEvent<string>>({ type: 'progress', loaded: part * size }).pipe(delay(200)),
      ),
      endWith<BsUploadEvent<string>>({ type: 'response', body: name }),
    );

  /** The message of a field that was left with something wrong in it. */
  protected problem(field: FieldTree<unknown>): string {
    const state = field();
    if (!state.touched() || state.valid()) return '';
    return state.errors()[0].message ?? 'This is not complete.';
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
    const { child, guardian } = this.model();
    const { number, group } = this.school.add({
      name: child.name,
      guardian: guardian.name,
      phone: guardian.phone.replace(/(..)(..)(....)(....)/, '+$1 $2 $3 $4'),
      email: guardian.email,
      clubs: this.clubs().slice(0, 1),
    });
    this.toasts.show(`${child.name} starts in class ${group}, with the number ${number}.`, {
      header: 'Enrolled',
      variant: 'success',
    });
    this.router.navigateByUrl('/school/students');
  }
}
