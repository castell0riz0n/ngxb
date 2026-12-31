import { Component, Directive, signal, viewChild, viewChildren } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  FormControl,
  FormGroup,
  FormsModule,
  NgForm,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import {
  form,
  FormField,
  FormRoot,
  max,
  maxLength,
  min,
  minLength,
  required,
  validateTree,
} from '@angular/forms/signals';
import { provideBsConfig } from '@whiteink/ngxb';
import { BsAutocomplete } from '@whiteink/ngxb/autocomplete';
import { BsButton } from '@whiteink/ngxb/button';
import { BsCombobox } from '@whiteink/ngxb/combobox';
import { BsInputDatepicker } from '@whiteink/ngxb/datepicker';
import { BsFileUpload } from '@whiteink/ngxb/file-upload';
import { BsMarkdownEditor } from '@whiteink/ngxb/markdown';
import { BsMask } from '@whiteink/ngxb/mask';
import { BsMoneyField } from '@whiteink/ngxb/money-input';
import { BsMultiselect } from '@whiteink/ngxb/multiselect';
import { BsNumberField } from '@whiteink/ngxb/number-input';
import { BsOtpInput } from '@whiteink/ngxb/otp-input';
import { BsPasswordInput } from '@whiteink/ngxb/password-input';
import { BsDualRange } from '@whiteink/ngxb/range';
import { BsRating } from '@whiteink/ngxb/rating';
import { BsRichEditor } from '@whiteink/ngxb/rich-editor';
import { BsSearchField } from '@whiteink/ngxb/search-input';
import { BsSelect } from '@whiteink/ngxb/select';
import { BsTagsInput } from '@whiteink/ngxb/tags-input';
import { BsTimeField } from '@whiteink/ngxb/time-input';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsErrorSummary, BsForm, BsFormField } from './public-api';

/** What stands in the message of the field, if it is seen. */
const message = (id: string) => {
  const found = el(`#${id} > .invalid-feedback`);
  return found && getComputedStyle(found).display !== 'none' ? found.textContent.trim() : '';
};
/** As people read it, without the line breaks of the template. */
const read = (element: Element) => element.textContent.replace(/\s+/g, ' ').trim();
const entries = () => [...document.querySelectorAll('bs-error-summary li')];
const blur = async (page: Page<unknown>, selector: string) => {
  el(selector).focus();
  el(selector).blur();
  await page.settle();
};

@Component({
  imports: [
    BsAutocomplete,
    BsCombobox,
    BsDualRange,
    BsFileUpload,
    BsFormField,
    BsInputDatepicker,
    BsMarkdownEditor,
    BsMask,
    BsMoneyField,
    BsMultiselect,
    BsNumberField,
    BsOtpInput,
    BsPasswordInput,
    BsRating,
    BsRichEditor,
    BsSearchField,
    BsSelect,
    BsTagsInput,
    BsTimeField,
    ReactiveFormsModule,
  ],
  template: `
    <main>
      <h1>Fields</h1>
      <bs-form-field id="text" label="Text" help="Any."
        ><input class="form-control" [formControl]="empty()"
      /></bs-form-field>
      <bs-form-field id="area" label="Area" help="Any.">
        <textarea class="form-control" [formControl]="empty()"></textarea>
      </bs-form-field>
      <bs-form-field id="native" label="Native" help="Any."
        ><select class="form-control" [formControl]="empty()">
          <option value="a">A</option>
        </select>
      </bs-form-field>
      <bs-form-field id="check" label="Check" help="Any."
        ><input class="check" type="checkbox" [formControl]="empty()"
      /></bs-form-field>
      <bs-form-field id="switch" label="Switch" help="Any."
        ><div class="switch"><input type="checkbox" switch [formControl]="empty()" /></div>
      </bs-form-field>
      <bs-form-field id="date" label="Date" help="Any."
        ><input class="form-control" bsDatepicker [formControl]="empty()"
      /></bs-form-field>
      <bs-form-field id="mask" label="Mask" help="Any."
        ><input class="form-control" bsMask="00" [formControl]="empty()"
      /></bs-form-field>
      <bs-form-field id="otp" label="Code" help="Any."
        ><div class="otp"><input bsOtpInput maxlength="4" [formControl]="empty()" /></div>
      </bs-form-field>
      <bs-form-field id="password" label="Password" help="Any."
        ><div class="form-control form-adorn">
          <input class="form-ghost" bsPasswordInput [formControl]="empty()" />
        </div>
      </bs-form-field>
      <bs-form-field id="number" label="Number" help="Any."
        ><bs-number-input [formControl]="empty()"
      /></bs-form-field>
      <bs-form-field id="money" label="Money" help="Any."
        ><bs-money-input currency="EUR" [formControl]="empty()"
      /></bs-form-field>
      <bs-form-field id="search" label="Search" help="Any."
        ><bs-search-input [formControl]="empty()"
      /></bs-form-field>
      <bs-form-field id="time" label="Time" help="Any."
        ><bs-time-input [formControl]="empty()"
      /></bs-form-field>
      <bs-form-field id="select" label="Select" help="Any."
        ><bs-select [options]="options" [formControl]="empty()"
      /></bs-form-field>
      <bs-form-field id="combobox" label="Combobox" help="Any."
        ><bs-combobox search [options]="options" [formControl]="empty()"
      /></bs-form-field>
      <bs-form-field id="popup" label="Popup" help="Any."
        ><bs-combobox search searchIn="popup" [options]="options" [formControl]="empty()"
      /></bs-form-field>
      <bs-form-field id="multiselect" label="Multiselect" help="Any."
        ><bs-multiselect [options]="options" [formControl]="empty()"
      /></bs-form-field>
      <bs-form-field id="autocomplete" label="Autocomplete" help="Any."
        ><bs-autocomplete [options]="options" [formControl]="empty()"
      /></bs-form-field>
      <bs-form-field id="tags" label="Tags" help="Any."
        ><bs-tags-input [formControl]="empty()"
      /></bs-form-field>
      <bs-form-field id="files" label="Files" help="Any."
        ><bs-file-upload [formControl]="empty()"
      /></bs-form-field>
      <bs-form-field id="markdown" label="Markdown" help="Any."
        ><bs-markdown-editor [formControl]="empty()"
      /></bs-form-field>
      <bs-form-field id="rich" label="Rich" help="Any."
        ><bs-rich-editor [formControl]="empty()"
      /></bs-form-field>
      <bs-form-field id="rating" label="Rating" help="Any."
        ><bs-rating [formControl]="empty()"
      /></bs-form-field>
      <bs-form-field id="range" label="Range" help="Any."
        ><bs-dual-range [formControl]="empty()"
      /></bs-form-field>
    </main>
  `,
})
class AllFields {
  protected readonly options = ['One', 'Two'];
  readonly fields = viewChildren(BsFormField);
  /** Wrong whatever it holds. */
  private readonly control = new FormControl<any>(null, () => ({ wrong: 'This is wrong.' }));
  protected readonly empty = () => this.control;
  touch(isTouched: boolean): void {
    if (isTouched) this.control.markAsTouched();
    else this.control.markAsUntouched();
  }
}

/** What has the name for screen readers, and takes the focus. */
const IDS =
  'text area native check switch date mask otp password number money search time select combobox popup multiselect autocomplete tags files markdown rich rating range'.split(
    ' ',
  );

const focused = () => document.activeElement as HTMLElement;
const describedBy = (element: Element) =>
  (element.getAttribute('aria-describedby') ?? '')
    .split(' ')
    .filter(Boolean)
    .map((id) => document.getElementById(id)?.textContent?.trim());

describe('bs-form-field', () => {
  it('ties the label, the help and the message to each kind of control', async () => {
    const page = await Page.open(AllFields);
    const fields = page.host.fields();
    expect(fields).toHaveLength(IDS.length);

    const seen = () =>
      IDS.map((id, index) => {
        fields[index].focus();
        const control = focused();
        expect(el(`#${id}`).contains(control), `${id} takes the focus`).toBe(true);
        // Two thumbs have names of their own, in a group with the name of the field.
        const named = id === 'range' ? el('bs-dual-range') : control;
        const label = el(`#${id} label`) as HTMLLabelElement;
        const isNamed =
          (named.id && label.htmlFor === named.id) ||
          named.getAttribute('aria-labelledby')?.split(' ').includes(label.id);
        expect(!!isNamed, `${id} has its label`).toBe(true);
        return [id, describedBy(named), named.getAttribute('aria-invalid'), message(id)] as const;
      });

    for (const [id, texts, isInvalid, text] of seen()) {
      expect(texts, id).toContain('Any.');
      expect(texts, id).not.toContain('This is wrong.');
      expect([isInvalid ?? 'false', text], id).toEqual(['false', '']);
    }
    page.host.touch(true);
    await page.settle();
    for (const [id, texts, isInvalid, text] of seen()) {
      expect(texts, id).toEqual(expect.arrayContaining(['Any.', 'This is wrong.']));
      expect([isInvalid, text], id).toEqual(['true', 'This is wrong.']);
    }
    expect(el('.otp').classList).toContain('is-invalid');
    page.host.touch(false);
    await page.settle();
    for (const [id, texts] of seen()) expect(texts, id).not.toContain('This is wrong.');
    expect(document.querySelectorAll('[aria-invalid=true]')).toHaveLength(0);
    expect(document.querySelectorAll('.is-invalid')).toHaveLength(0);
  });

  it.each(['ltr', 'rtl'])('is accessible in %s, also with errors', async (dir) => {
    document.documentElement.dir = dir;
    onTestFinished(() => document.documentElement.removeAttribute('dir'));
    const page = await Page.open(AllFields);
    await expectAccessible();
    page.host.touch(true);
    await page.settle();
    await expectAccessible();
  });

  it('leaves what the app has written', async () => {
    @Component({
      imports: [BsFormField, ReactiveFormsModule],
      template: `
        <p id="own">Own.</p>
        <bs-form-field id="field" label="Name" [help]="help()">
          <input id="name" aria-describedby="own" [formControl]="name" />
        </bs-form-field>
      `,
    })
    class Host {
      readonly help = signal('Help.');
      readonly name = new FormControl('', Validators.required);
    }
    const page = await Page.open(Host);
    expect(el<HTMLLabelElement>('label').htmlFor).toBe('name');
    expect(describedBy(el('#name'))).toEqual(['Own.', 'Help.']);
    await blur(page, '#name');
    expect(describedBy(el('#name'))).toEqual(['Own.', 'Fill in this field.', 'Help.']);
    page.host.help.set('');
    page.host.name.setValue('a');
    await page.settle();
    expect(describedBy(el('#name'))).toEqual(['Own.']);
  });

  it('puts the label behind a check box', async () => {
    await Page.open(AllFields);
    for (const id of ['check', 'switch']) {
      const [box, label] = [`.${id}`, 'label'].map((one) =>
        el(`#${id} ${one}`).getBoundingClientRect(),
      );
      expect(label.left, id).toBeGreaterThanOrEqual(box.right);
      const middle = ({ top, bottom }: DOMRect) => (top + bottom) / 2;
      expect(Math.abs(middle(label) - middle(box)), id).toBeLessThan(3);
    }
  });

  it.each(['check', 'switch'])('marks a wrong %s', async (id) => {
    const page = await Page.open(AllFields);
    const border = () => getComputedStyle(el(`#${id} .${id}`)).borderTopColor;
    const before = border();
    page.host.touch(true);
    await page.settle();
    await expect.poll(border).not.toBe(before);
  });

  it('follows a control that comes later or is another one', async () => {
    @Component({
      imports: [BsFormField, ReactiveFormsModule],
      template: `
        <bs-form-field id="field" label="Name">
          @if (isThere()) {
            <input [formControl]="control()" />
          }
        </bs-form-field>
      `,
    })
    class Host {
      readonly isThere = signal(false);
      readonly control = signal(new FormControl('', Validators.required));
    }
    const page = await Page.open(Host);
    page.host.control().markAsTouched();
    page.host.isThere.set(true);
    await page.settle();
    expect(message('field')).toBe('Fill in this field.');
    const other = new FormControl('x', Validators.email);
    page.host.control.set(other);
    await page.settle();
    expect(message('field')).toBe('');
    other.markAsTouched();
    await page.settle();
    expect(message('field')).toBe('Enter an e-mail address, such as name@example.com.');
  });
});

describe('the text of an error', () => {
  @Component({
    imports: [BsFormField, BsInputDatepicker, FormField, ReactiveFormsModule],
    template: `
      <bs-form-field id="reactive" label="A" [messages]="messages()">
        <input [formControl]="control" />
      </bs-form-field>
      <bs-form-field id="signal" label="B" [messages]="messages()">
        <input [formField]="fields.text" />
      </bs-form-field>
      <bs-form-field id="long" label="C"><input [formField]="fields.long" /></bs-form-field>
      <bs-form-field id="own" label="D"><input [formField]="fields.own" /></bs-form-field>
      <bs-form-field id="date" label="E"><input bsDatepicker [formControl]="date" /></bs-form-field>
    `,
  })
  class Host {
    readonly messages = signal<Record<string, string | ((limit: string) => string)>>({});
    readonly control = new FormControl('a', Validators.minLength(12));
    readonly date = new FormControl<string | null>(null, Validators.required);
    readonly fields = form(signal({ text: 'a', long: 'abc', own: '' }), (path) => {
      minLength(path.text, 12);
      maxLength(path.long, 2);
      required(path.own, { message: 'Your name, please.' });
    });
  }
  const touch = async (page: Page<Host>) => {
    page.host.control.markAsTouched();
    page.host.fields().markAsTouched();
    await page.settle();
  };

  it('is the same in all kinds of forms', async () => {
    const page = await Page.open(Host);
    await touch(page);
    expect(message('reactive')).toBe('Enter at least 12 characters.');
    expect(message('signal')).toBe('Enter at least 12 characters.');
    expect(message('long')).toBe('Enter at most 2 characters.');
    expect(message('own')).toBe('Your name, please.');
  });

  // Angular itself writes it in two ways, and people should not have to know which.
  it.each(['minLength', 'minlength'])('is that of the field first, as %s', async (kind) => {
    const page = await Page.open(Host);
    page.host.messages.set({ [kind]: (limit) => `${limit}!` });
    await touch(page);
    expect([message('reactive'), message('signal')]).toEqual(['12!', '12!']);
  });

  it('comes from the settings, also as minlength', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideBsConfig({ form: { labels: { errors: { minlength: (limit) => `${limit}?` } } } }),
      ],
    });
    const page = await Page.open(Host);
    await touch(page);
    expect([message('reactive'), message('signal')]).toEqual(['12?', '12?']);
  });

  it('names the limit that the control has', async () => {
    @Component({
      imports: [BsFormField, BsTimeField, FormField, ReactiveFormsModule],
      template: `
        <bs-form-field id="early" label="A">
          <bs-time-input minTime="09:00" [formControl]="early" />
        </bs-form-field>
        <bs-form-field id="late" label="B">
          <bs-time-input maxTime="17:00" [formControl]="late" />
        </bs-form-field>
        <bs-form-field id="min" label="C"><input [formControl]="min" /></bs-form-field>
        <bs-form-field id="max" label="D"><input [formControl]="max" /></bs-form-field>
        <bs-form-field id="low" label="E">
          <input type="number" [formField]="fields.low" />
        </bs-form-field>
        <bs-form-field id="high" label="F">
          <input type="number" [formField]="fields.high" />
        </bs-form-field>
        <bs-form-field id="files" label="G"><input [formControl]="files" /></bs-form-field>
      `,
    })
    class Limits {
      readonly early = new FormControl('08:00');
      readonly late = new FormControl('18:00');
      readonly min = new FormControl(1, Validators.min(5));
      readonly max = new FormControl(9, Validators.max(5));
      readonly files = new FormControl('', () => ({ bsUploadFailed: { count: 2 } }));
      readonly fields = form(signal({ low: 1, high: 9 }), ({ low, high }) => {
        min(low, 5);
        max(high, 5);
      });
    }
    const page = await Page.open(Limits);
    const { early, late, min: low, max: high, files, fields } = page.host;
    for (const control of [early, late, low, high, files]) control.markAsTouched();
    fields().markAsTouched();
    await page.settle();
    expect(['early', 'late', 'min', 'max', 'low', 'high', 'files'].map(message)).toEqual([
      'Enter 09:00 or later.',
      'Enter 17:00 or earlier.',
      'Enter 5 or more.',
      'Enter 5 or less.',
      'Enter 5 or more.',
      'Enter 5 or less.',
      '2 files were not uploaded. Try again, or remove them.',
    ]);
  });

  it('comes from the settings, with the digits of the language', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideBsConfig({
          locale: 'fa',
          form: { labels: { errors: { minLength: (limit) => `دست‌کم ${limit}` } } },
        }),
      ],
    });
    const page = await Page.open(Host);
    await touch(page);
    expect([message('reactive'), message('signal')]).toEqual(['دست‌کم ۱۲', 'دست‌کم ۱۲']);
    expect(message('long')).toBe('Enter at most ۲ characters.');
  });

  it('says what cannot be read before what is empty', async () => {
    const page = await Page.open(Host);
    el('#date input').focus();
    await page.press('nonsense');
    await blur(page, '#date input');
    expect(page.host.date.errors).toHaveProperty('required');
    expect(message('date')).toBe('Enter a date, or choose one from the calendar.');
  });
});

/** The same form in three kinds. */
@Directive()
abstract class Kind {
  readonly hasSummary = signal(false);
  readonly form = viewChild.required(BsForm);
  sent = 0;
  abstract fill(): void;
  protected send(): void {
    if (!this.isRight()) return;
    this.sent++;
    this.clear();
  }
  protected abstract isRight(): boolean;
  protected abstract clear(): void;
}
const imports = [BsCombobox, BsErrorSummary, BsForm, BsFormField, BsNumberField];

@Component({
  imports: [...imports, ReactiveFormsModule],
  template: `
    <main>
      <h1>Trip</h1>
      <h2>Form</h2>
      <form [formGroup]="group" bsForm (ngSubmit)="send()">
        @if (hasSummary()) {
          <bs-error-summary headingLevel="3" />
        }
        <bs-form-field id="number" label="Guests"
          ><bs-number-input formControlName="number"
        /></bs-form-field>
        <bs-form-field id="city" label="City"
          ><bs-combobox [options]="['Rome']" formControlName="city"
        /></bs-form-field>
        <button id="send" class="btn-solid">Send</button>
      </form>
    </main>
  `,
})
class Reactive extends Kind {
  readonly group = new FormGroup({
    number: new FormControl<number | null>(null, Validators.required),
    city: new FormControl<string | null>(null, Validators.required),
  });
  fill = () => this.group.setValue({ number: 1, city: 'Rome' });
  protected isRight = () => this.group.valid;
  protected clear = () => this.group.reset();
}

@Component({
  imports: [...imports, FormsModule],
  template: `
    <main>
      <h1>Trip</h1>
      <h2>Form</h2>
      <form bsForm #f="ngForm" (ngSubmit)="send()">
        @if (hasSummary()) {
          <bs-error-summary headingLevel="3" />
        }
        <bs-form-field id="number" label="Guests"
          ><bs-number-input name="number" required [(ngModel)]="number"
        /></bs-form-field>
        <bs-form-field id="city" label="City"
          ><bs-combobox [options]="['Rome']" name="city" required [(ngModel)]="city"
        /></bs-form-field>
        <button id="send" class="btn-solid">Send</button>
      </form>
    </main>
  `,
})
class TemplateDriven extends Kind {
  readonly ngForm = viewChild.required<NgForm>('f');
  readonly number = signal<number | null>(null);
  readonly city = signal<string | null>(null);
  fill = () => {
    this.number.set(1);
    this.city.set('Rome');
  };
  protected isRight = () => !!this.ngForm().valid;
  protected clear = () => this.ngForm().resetForm();
}

@Component({
  imports: [...imports, FormField],
  template: `
    <main>
      <h1>Trip</h1>
      <h2>Form</h2>
      <form [bsForm]="fields" (submit)="send()">
        @if (hasSummary()) {
          <bs-error-summary headingLevel="3" />
        }
        <bs-form-field id="number" label="Guests"
          ><bs-number-input [formField]="fields.number"
        /></bs-form-field>
        <bs-form-field id="city" label="City"
          ><bs-combobox [options]="['Rome']" [formField]="fields.city"
        /></bs-form-field>
        <button id="send" class="btn-solid">Send</button>
      </form>
    </main>
  `,
})
class Signals extends Kind {
  readonly model = signal({ number: null as number | null, city: null as string | null });
  // The order of the page counts, and not this one.
  readonly fields = form(this.model, (path) => {
    required(path.city);
    required(path.number);
  });
  fill = () => this.model.set({ number: 1, city: 'Rome' });
  protected isRight = () => this.fields().valid();
  protected clear = () => this.fields().reset({ number: null, city: null });
}

describe.each([
  ['reactive', Reactive],
  ['template-driven', TemplateDriven],
  ['signal', Signals],
])('form[bsForm] with %s forms', (_, type) => {
  const open = (setup?: (host: Kind) => void) => Page.open<Kind>(type as any, setup);

  it('jumps to the first wrong field', async () => {
    const page = await open();
    expect(el('form').hasAttribute('novalidate')).toBe(true);
    await page.click('#send');
    expect(page.host.sent).toBe(0);
    expect(focused()).toBe(el('#number input'));
    expect(['number', 'city'].map(message)).toEqual(Array(2).fill('Fill in this field.'));

    await page.press('4');
    expect(message('number')).toBe('');
    await page.click('#send');
    expect(focused()).toBe(el('#city [role=combobox]'));
  });

  it('jumps to the summary, and from there to a field', async () => {
    const page = await open((host) => host.hasSummary.set(true));
    expect(el('bs-error-summary').textContent.trim()).toBe('');
    await blur(page, '#number input');
    expect(entries(), 'only after a try to send').toHaveLength(0);

    await page.click('#send');
    expect(focused().getAttribute('role')).toBe('heading');
    expect(focused().ariaLevel).toBe('3');
    expect(read(focused())).toBe('2 things to correct');
    expect(entries().map(read)).toEqual([
      'Guests: Fill in this field.',
      'City: Fill in this field.',
    ]);
    await expectAccessible();

    await page.click(entries()[0].querySelector('button')!);
    expect(focused()).toBe(el('#number input'));
    await page.press('4');
    expect(entries()).toHaveLength(1);
    expect(read(el('bs-error-summary [role=heading]'))).toBe('1 thing to correct');

    page.host.fill();
    await page.settle();
    expect(entries()).toHaveLength(0);
    // What is wrong again later is not for the summary, until the next try.
    el('#number input').focus();
    await page.press('{Backspace}');
    await blur(page, '#number input');
    expect(message('number')).toBe('Fill in this field.');
    expect(entries()).toHaveLength(0);
  });

  it('shows no errors after a form was sent and is empty again', async () => {
    const page = await open();
    page.host.fill();
    await page.settle();
    await page.click('#send');
    expect(page.host.sent).toBe(1);
    expect(['number', 'city'].map(message)).toEqual(['', '']);
    // Safari gives a button that is clicked no focus.
    expect([el('#send'), document.body]).toContain(focused());
  });

  it('can be told to show the errors', async () => {
    const page = await open();
    expect(page.host.form().showErrors()).toBe(true);
    await page.settle();
    expect(focused()).toBe(el('#number input'));
    page.host.fill();
    await page.settle();
    expect(page.host.form().showErrors()).toBe(false);
  });
});

describe('form[bsForm]', () => {
  it('shows errors of the form itself', async () => {
    @Component({
      imports: [BsErrorSummary, BsForm, BsFormField, ReactiveFormsModule],
      template: `
        <form bsForm [formGroup]="group">
          <bs-error-summary />
          <bs-form-field label="A"><input formControlName="a" /></bs-form-field>
          <div formGroupName="inner"><input formControlName="b" /></div>
          <button id="send">Send</button>
        </form>
      `,
    })
    class Host {
      readonly group = new FormGroup(
        {
          a: new FormControl('', Validators.required),
          inner: new FormGroup({ b: new FormControl('', Validators.email) }, () => ({
            pair: 'These two do not fit.',
          })),
        },
        () => ({ all: 'Nothing fits.' }),
      );
    }
    const page = await Page.open(Host);
    await page.click('#send');
    expect(entries().map(read)).toEqual([
      'A: Fill in this field.',
      'Nothing fits.',
      'These two do not fit.',
    ]);
    expect(document.querySelectorAll('li button')).toHaveLength(1);
  });

  it('shows errors of a tree that stand in no bs-form-field', async () => {
    @Component({
      imports: [BsErrorSummary, BsForm, BsFormField, BsNumberField, FormField],
      template: `
        <form [bsForm]="fields">
          <bs-error-summary />
          <bs-form-field label="A"><input [formField]="fields.a" /></bs-form-field>
          <bs-number-input aria-label="B" [formField]="fields.b" />
          <button id="send">Send</button>
        </form>
      `,
    })
    class Host {
      readonly fields = form(signal({ a: '', b: null as number | null, hidden: '' }), (path) => {
        required(path.a);
        required(path.b, { message: 'Enter B.' });
        required(path.hidden, { message: 'Go back to the first step.' });
        validateTree(path, () => ({ kind: 'all', message: 'Nothing fits.' }));
      });
    }
    const page = await Page.open(Host);
    await page.click('#send');
    const texts = entries().map(read);
    expect(texts.slice(0, 2)).toEqual(['A: Fill in this field.', 'Enter B.']);
    expect(texts.slice(2).sort()).toEqual(['Go back to the first step.', 'Nothing fits.']);
    await page.click(document.querySelectorAll<HTMLElement>('li button')[1]);
    expect(focused()).toBe(el('bs-number-input input'));
  });

  it('jumps to what a server refuses', async () => {
    let answer!: () => void;
    @Component({
      imports: [BsForm, BsFormField, FormField, FormRoot],
      template: `
        <form [formRoot]="fields" [bsForm]="fields">
          <bs-form-field id="a" label="A"><input [formField]="fields.a" /></bs-form-field>
          <button id="send">Send</button>
        </form>
      `,
    })
    class Host {
      readonly isSlow = signal(true);
      readonly fields = form(signal({ a: 'a' }), {
        submission: {
          action: async (tree) => {
            const error = { kind: 'taken', message: 'This is taken.', fieldTree: tree.a };
            return this.isSlow() ? new Promise((done) => (answer = () => done(error))) : error;
          },
        },
      });
    }
    const page = await Page.open(Host);
    await page.click('#send');
    expect([el('#send'), document.body]).toContain(focused());
    answer();
    await expect.poll(() => message('a')).toBe('This is taken.');
    await expect.poll(focused).toBe(el('#a input'));

    await page.press('b');
    expect(message('a')).toBe('');
    page.host.isSlow.set(false);
    await page.click('#send');
    await expect.poll(focused).toBe(el('#a input'));
  });

  it('keeps each text together in the other direction, and a long one at its bullet', async () => {
    @Component({
      imports: [BsErrorSummary, BsForm, BsFormField, FormField],
      template: `
        <form dir="rtl" style="width: 12rem" [bsForm]="fields">
          <bs-error-summary />
          <bs-form-field id="field" label="A name that needs two lines" help="Any.">
            <input [formField]="fields.a" />
          </bs-form-field>
          <button id="send">Send</button>
        </form>
      `,
    })
    class Host {
      readonly fields = form(signal({ a: '' }), ({ a }) => required(a));
    }
    const page = await Page.open(Host);
    await page.click('#send');
    /** Where the last sign of a text is drawn. In a text to the right, it is at the right. */
    const lastSign = (selector: string) => {
      const text = [...document.querySelectorAll(selector)].at(-1)!.lastChild!;
      const range = document.createRange();
      const { length } = text.textContent!.trimEnd();
      const at = (from: number) => {
        range.setStart(text, from);
        range.setEnd(text, from + 1);
        return range.getBoundingClientRect().left;
      };
      return at(length - 1) - at(length - 2);
    };
    for (const one of [
      'label bdi',
      'li bdi',
      '.invalid-feedback bdi',
      '.form-text bdi',
      '[role=heading] bdi',
    ]) {
      expect(document.querySelector(one), one).not.toBeNull();
      expect(lastSign(one), one).toBeGreaterThan(0);
    }
    // The bullet stands at the first line of the row, and the row is as high as the button.
    const [row, button] = [el('li'), el('li button')].map((it) => it.getBoundingClientRect());
    expect(button.height).toBeGreaterThan(40);
    expect(getComputedStyle(el('li button')).verticalAlign).toBe('top');
    expect(Math.abs(row.height - button.height)).toBeLessThan(3);
  });

  it('goes with a button that sends by itself, as in what ng generate writes', async () => {
    @Component({
      imports: [BsButton, BsForm, BsFormField, ReactiveFormsModule],
      template: `
        <form bsForm [formGroup]="form">
          <bs-form-field id="field" label="Name"><input formControlName="name" /></bs-form-field>
          <button id="send" type="submit" bsButton [action]="save">Save</button>
        </form>
      `,
    })
    class Host {
      sent = 0;
      readonly form = new FormGroup({ name: new FormControl('', Validators.required) });
      readonly save = (): Promise<void> | void => {
        if (this.form.valid) return Promise.resolve(void this.sent++);
      };
    }
    const page = await Page.open(Host);
    await page.click('#send');
    expect(message('field')).toBe('Fill in this field.');
    expect(document.activeElement).toBe(el('#field input'));
    expect(page.host.sent).toBe(0);
    await page.press('A');
    await page.click('#send');
    expect(page.host.sent).toBe(1);
    expect(message('field')).toBe('');
  });

  it('keeps to the step of a longer form', async () => {
    @Component({
      imports: [BsErrorSummary, BsForm, BsFormField, FormField],
      template: `
        <form [bsForm]="steps[step()]" (submit)="next()">
          <bs-error-summary />
          <bs-form-field id="field" label="A">
            <input [formField]="steps[step()].a" />
          </bs-form-field>
          <button id="send">Next</button>
        </form>
      `,
    })
    class Host {
      readonly step = signal(0);
      readonly model = signal({ one: { a: '' }, two: { a: '' } });
      readonly fields = form(this.model, ({ one, two }) => {
        required(one.a);
        required(two.a);
      });
      readonly steps = [this.fields.one, this.fields.two];
      next(): void {
        if (this.steps[this.step()]().valid()) this.step.set(1);
      }
    }
    const page = await Page.open(Host);
    await page.click('#send');
    expect(document.querySelectorAll('li')).toHaveLength(1);
    await page.click(el('li button'));
    await page.press('x');
    await page.click('#send');
    expect(page.host.step()).toBe(1);
    expect(message('field'), 'nobody was there yet').toBe('');
    expect(document.querySelectorAll('li')).toHaveLength(0);
  });

  it('knows a control that takes its value only when the form is sent', async () => {
    @Component({
      imports: [BsForm, BsFormField, ReactiveFormsModule],
      template: `
        <form bsForm [formGroup]="group">
          <bs-form-field id="a" label="A"><input formControlName="a" /></bs-form-field>
          <button id="send">Send</button>
        </form>
      `,
    })
    class Host {
      readonly group = new FormGroup(
        { a: new FormControl('a@b.cd', [Validators.required, Validators.email]) },
        { updateOn: 'submit' },
      );
    }
    const page = await Page.open(Host);
    el<HTMLInputElement>('#a input').select();
    await page.press('x');
    await page.click('#send');
    expect(message('a')).toBe('Enter an e-mail address, such as name@example.com.');
    expect(focused()).toBe(el('#a input'));
  });
});
