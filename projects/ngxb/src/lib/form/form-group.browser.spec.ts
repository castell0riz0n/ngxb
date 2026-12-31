import { Component, Directive, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  AbstractControl,
  FormControl,
  FormGroup,
  FormsModule,
  NG_VALIDATORS,
  NgForm,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { form, FormField, required, validate } from '@angular/forms/signals';
import { userEvent } from 'vitest/browser';
import { provideBsConfig } from '@whiteink/ngxb';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsErrorSummary, BsForm, BsFormField } from './public-api';

const ROOMS = ['Single', 'Double'];
const DAYS = ['mon', 'tue'] as const;
const NONE = { mon: false, tue: false };

const oneOf = ({ value }: AbstractControl) =>
  Object.values(value).some(Boolean) ? null : { none: 'Choose a day.' };

/** The same form in three kinds: rooms are radio buttons, and days are check boxes. */
@Directive()
abstract class Kind {
  readonly hasSummary = signal(false);
  readonly hasOptions = signal(true);
  readonly rooms = ROOMS;
  readonly days = DAYS;
  abstract reset(): void;
}

const imports = [BsErrorSummary, BsForm, BsFormField];

@Component({
  imports: [...imports, ReactiveFormsModule],
  template: `
    <main>
      <form bsForm [formGroup]="form">
        @if (hasSummary()) {
          <bs-error-summary />
        }
        <bs-form-field id="room" label="Room" help="Any.">
          @if (hasOptions()) {
            @for (room of rooms; track room) {
              <label>
                <input type="radio" class="radio" formControlName="room" [value]="room" />
                {{ room }}
              </label>
            }
          }
        </bs-form-field>
        <bs-form-field id="days" label="Days" formGroupName="days">
          @if (hasOptions()) {
            @for (day of days; track day) {
              <label>
                <input type="checkbox" class="check" [formControlName]="day" /> {{ day }}
              </label>
            }
          }
        </bs-form-field>
        <button id="send">Send</button>
      </form>
    </main>
  `,
})
class Reactive extends Kind {
  readonly form = new FormGroup({
    room: new FormControl('', Validators.required),
    days: new FormGroup({ mon: new FormControl(false), tue: new FormControl(false) }, oneOf),
  });
  reset(): void {
    this.form.reset();
  }
}

@Directive({
  selector: '[appOneOf]',
  providers: [{ provide: NG_VALIDATORS, useExisting: OneOf, multi: true }],
})
class OneOf {
  readonly validate = oneOf;
}

@Component({
  imports: [...imports, FormsModule, OneOf],
  template: `
    <main>
      <form bsForm>
        @if (hasSummary()) {
          <bs-error-summary />
        }
        <bs-form-field id="room" label="Room" help="Any.">
          @if (hasOptions()) {
            @for (one of rooms; track one) {
              <label>
                <input
                  type="radio"
                  class="radio"
                  name="room"
                  required
                  [value]="one"
                  [(ngModel)]="room"
                />
                {{ one }}
              </label>
            }
          }
        </bs-form-field>
        <bs-form-field id="days" label="Days" ngModelGroup="days" appOneOf>
          @if (hasOptions()) {
            @for (day of days; track day) {
              <label>
                <input type="checkbox" class="check" [name]="day" [(ngModel)]="chosen[day]" />
                {{ day }}
              </label>
            }
          }
        </bs-form-field>
        <button id="send">Send</button>
      </form>
    </main>
  `,
})
class TemplateDriven extends Kind {
  room = '';
  chosen = { ...NONE };
  private readonly ngForm = viewChild.required(NgForm);
  reset(): void {
    this.ngForm().resetForm();
  }
}

@Component({
  imports: [...imports, FormField],
  template: `
    <main>
      <form [bsForm]="fields">
        @if (hasSummary()) {
          <bs-error-summary />
        }
        <bs-form-field id="room" label="Room" help="Any.">
          @if (hasOptions()) {
            @for (room of rooms; track room) {
              <label>
                <input type="radio" class="radio" [value]="room" [formField]="fields.room" />
                {{ room }}
              </label>
            }
          }
        </bs-form-field>
        <bs-form-field id="days" label="Days" [group]="fields.days">
          @if (hasOptions()) {
            @for (day of days; track day) {
              <label>
                <input type="checkbox" class="check" [formField]="fields.days[day]" /> {{ day }}
              </label>
            }
          }
        </bs-form-field>
        <button id="send">Send</button>
      </form>
    </main>
  `,
})
class Signals extends Kind {
  readonly fields = form(signal({ room: '', days: NONE }), (path) => {
    required(path.room);
    validate(path.days, ({ value }) =>
      Object.values(value()).some(Boolean) ? null : { kind: 'none', message: 'Choose a day.' },
    );
  });
  reset(): void {
    this.fields().reset();
  }
}

const all = (selector: string) => [...document.querySelectorAll<HTMLInputElement>(selector)];
const read = (element?: Element | null) => element?.textContent.replace(/\s+/g, ' ').trim() ?? '';
const texts = (element: Element, attribute: string) =>
  (element.getAttribute(attribute) ?? '')
    .split(' ')
    .filter(Boolean)
    .map((id) => read(document.getElementById(id)));
const message = (id: string) => read(document.querySelector(`#${id} > .invalid-feedback`));
const focused = () => document.activeElement;

describe.each([
  ['reactive', Reactive],
  ['template-driven', TemplateDriven],
  ['signal', Signals],
])('bs-form-field around a group in %s forms', (_, Host) => {
  it('is a group with a name', async () => {
    await Page.open<Kind>(Host);
    expect(el('#room').getAttribute('role')).toBe('radiogroup');
    expect(texts(el('#room'), 'aria-labelledby')).toEqual(['Room']);
    expect(texts(el('#room'), 'aria-describedby')).toEqual(['Any.']);
    expect(el('#days').getAttribute('role')).toBe('group');
    expect(texts(el('#days'), 'aria-labelledby')).toEqual(['Days']);
    expect(all('.form-label > bdi').map(read)).toEqual(['Room', 'Days']);
    // The labels are those of the options.
    expect(all('label').map(read)).toEqual([...ROOMS, ...DAYS]);
    expect(all('label[for]')).toEqual([]);
    const names = new Set(all('[type=radio]').map(({ name }) => name));
    expect(names.size).toBe(1);
    expect([...names][0]).not.toBe('');
  });

  it('shows the error of the group, and goes to its first option', async () => {
    const page = await Page.open<Kind>(Host);
    expect([message('room'), message('days')]).toEqual(['', '']);
    await page.click('#send');
    expect(focused()).toBe(all('[type=radio]')[0]);
    expect(message('room')).toBe('Choose one.');
    expect(message('days')).toBe('Choose a day.');
    expect(texts(el('#room'), 'aria-describedby')).toEqual([message('room'), 'Any.']);
    expect(texts(el('#days'), 'aria-describedby')).toEqual(['Choose a day.']);
    expect(el('#room').getAttribute('aria-invalid')).toBe('true');
    expect(all('input.is-invalid')).toHaveLength(4);
    expect(all('[type=checkbox][aria-invalid=true]')).toHaveLength(2);

    await page.press(' ');
    expect(message('room')).toBe('');
    expect(el('#room').getAttribute('aria-invalid')).toBeNull();
    await page.click('#days label:last-of-type');
    expect(message('days')).toBe('');
    expect(all('.is-invalid, [aria-invalid=true]')).toEqual([]);
  });

  it('stands in the summary once, with a way to it', async () => {
    const page = await Page.open<Kind>(Host);
    page.host.hasSummary.set(true);
    await page.settle();
    await page.click('#send');
    expect(all('li').map(read)).toEqual([`Room: ${message('room')}`, 'Days: Choose a day.']);
    const buttons = all('li button');
    expect(buttons).toHaveLength(2);
    buttons[1].click();
    expect(focused()).toBe(all('[type=checkbox]')[0]);
  });

  it('waits with the message until people leave the whole group', async () => {
    const page = await Page.open<Kind>(Host);
    all('[type=checkbox]')[0].focus();
    all('[type=checkbox]')[1].focus();
    await page.settle();
    expect(message('days')).toBe('');
    el('#send').focus();
    await page.settle();
    expect(message('days')).toBe('Choose a day.');
    // It has been seen, so it does not go away when they come back.
    all('[type=checkbox]')[0].focus();
    await page.settle();
    expect(message('days')).toBe('Choose a day.');
    page.host.reset();
    await page.settle();
    expect(message('days')).toBe('');
  });

  it('does not flash while the mouse goes from one option to the next', async () => {
    const page = await Page.open<Kind>(Host);
    let wasSeen = false;
    const observer = new MutationObserver(() => (wasSeen ||= message('days') !== ''));
    observer.observe(el('#days'), { childList: true, subtree: true });
    onTestFinished(() => observer.disconnect());
    all('[type=checkbox]')[0].focus();
    // A press on a label takes the focus away, and only the end of it brings it to the other box.
    await userEvent.click(el('#days label:last-of-type'), { delay: 200 });
    await page.settle();
    expect(all('[type=checkbox]')[1].checked).toBe(true);
    expect(wasSeen).toBe(false);
    // One that ends elsewhere has left the group.
    await userEvent.click(all('[type=checkbox]')[1]);
    await userEvent.click(el('main'), { position: { x: 1, y: 1 } });
    await expect.poll(() => message('days')).toBe('Choose a day.');
  });

  it('shows it when people send from inside of the group', async () => {
    const page = await Page.open<Kind>(Host);
    all('[type=checkbox]')[0].focus();
    await page.press('{Enter}');
    expect(message('days')).toBe('Choose a day.');
  });

  it('knows options that come later', async () => {
    const page = await Page.open<Kind>(Host);
    page.host.hasOptions.set(false);
    await page.settle();
    page.host.hasOptions.set(true);
    await page.settle();
    await page.click('#send');
    expect(focused()).toBe(all('[type=radio]')[0]);
    expect(all('input.is-invalid')).toHaveLength(4);
  });

  it.each(['ltr', 'rtl'])('is accessible in %s, also with errors', async (dir) => {
    document.documentElement.dir = dir;
    onTestFinished(() => document.documentElement.removeAttribute('dir'));
    const page = await Page.open<Kind>(Host);
    await expectAccessible();
    await page.click('#send');
    await expectAccessible();
  });
});

it('gives radio buttons a name of the browser, so that the arrow keys work', async () => {
  @Component({
    imports: [BsFormField, ReactiveFormsModule],
    template: `
      <bs-form-field label="Room">
        <label><input type="radio" value="a" [formControl]="room" /> A</label>
        <label><input type="radio" value="b" [formControl]="room" /> B</label>
      </bs-form-field>
      <input type="radio" name="own" />
    `,
  })
  class Host {
    readonly room = new FormControl('b');
  }
  const page = await Page.open(Host);
  page.host.room.setValue('a');
  await page.settle();
  all('input')[0].focus();
  await page.press('{ArrowDown}');
  expect(page.host.room.value).toBe('b');
  expect(all('input').map(({ checked }) => checked)).toEqual([false, true, false]);
});

describe('the text for what is required', () => {
  @Component({
    imports: [BsFormField, ReactiveFormsModule],
    template: `
      <bs-form-field id="text" label="A"><input [formControl]="empty" /></bs-form-field>
      <bs-form-field id="one" label="B">
        <label><input type="radio" value="a" [formControl]="empty" /> A</label>
      </bs-form-field>
      <bs-form-field id="some" label="C" [formGroup]="group">
        <label><input type="checkbox" formControlName="a" /> A</label>
      </bs-form-field>
      <bs-form-field id="box" label="D">
        <input type="checkbox" class="check" [formControl]="box" />
      </bs-form-field>
    `,
  })
  class Host {
    readonly empty = new FormControl('', Validators.required);
    readonly box = new FormControl(false, Validators.requiredTrue);
    readonly group = new FormGroup({ a: new FormControl(false) }, () => ({ required: true }));
  }
  const seen = async () => {
    const page = await Page.open(Host);
    for (const one of [page.host.empty, page.host.box, page.host.group]) one.markAsTouched();
    await page.settle();
    return ['text', 'one', 'some', 'box'].map(message);
  };

  it('fits the field', async () => {
    expect(await seen()).toEqual([
      'Fill in this field.',
      'Choose one.',
      'Choose at least one.',
      'Tick this box.',
    ]);
  });

  it('is that of the app everywhere, if it has one', async () => {
    TestBed.configureTestingModule({
      providers: [provideBsConfig({ form: { labels: { errors: { required: 'Needed.' } } } })],
    });
    expect(await seen()).toEqual(['Needed.', 'Needed.', 'Needed.', 'Needed.']);
  });
});
