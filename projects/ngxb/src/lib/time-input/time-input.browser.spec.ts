import { Component, signal, Type, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, NgModel, ReactiveFormsModule } from '@angular/forms';
import { form, FormField } from '@angular/forms/signals';
import { provideBsConfig } from '@whiteink/ngxb';
import { userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { el, Page } from '../../../testing/dom';
import { BsHourCycle, BsTimeField, BsTimeInput } from './public-api';

@Component({
  imports: [BsTimeInput],
  template: `
    <div [dir]="dir()">
      <input
        bsTimeInput
        class="form-control"
        aria-label="Time"
        [(value)]="value"
        [minTime]="min()"
        [maxTime]="max()"
        [step]="step()"
        [locale]="locale()"
        [hourCycle]="hourCycle()"
        [readonly]="readonly()"
      />
    </div>
    <button id="after">After</button>
  `,
})
class Host {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly value = signal<string | null>(null);
  readonly min = signal<string | undefined>(undefined);
  readonly max = signal<string | undefined>(undefined);
  readonly step = signal<number | undefined>(undefined);
  readonly locale = signal('en-US');
  readonly hourCycle = signal<BsHourCycle | undefined>(undefined);
  readonly readonly = signal(false);
}

@Component({
  imports: [BsTimeField],
  template: `
    <div [dir]="dir()">
      <label for="time">Doors open</label>
      <bs-time-input
        inputId="time"
        locale="en-GB"
        [step]="step()"
        [minTime]="min()"
        [maxTime]="max()"
        [disabled]="disabled()"
        panelClass="my-list"
        itemClass="my-time"
        [showList]="showList()"
        [(value)]="value"
      />
    </div>
    <button id="after">After</button>
  `,
})
class FieldHost {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly value = signal<string | null>('09:20');
  readonly min = signal<string | undefined>('08:00');
  readonly max = signal<string | undefined>('17:00');
  readonly step = signal(30);
  readonly disabled = signal(false);
  readonly showList = signal(true);
}

const input = () => el<HTMLInputElement>('input');
const button = () => el<HTMLButtonElement>('.btn-icon');
const items = () => [...document.querySelectorAll<HTMLElement>('.menu-item')];
const text = (element: Element | null) => element?.textContent.trim();

async function type(page: Page<unknown>, keys: string) {
  input().focus();
  input().select();
  await page.press(keys);
}

describe('input[bsTimeInput]', () => {
  it('writes the value as the language does', async () => {
    const page = await Page.open(Host, (host) => host.value.set('21:05'));
    expect(input().value).toBe('9:05 PM');
    page.host.hourCycle.set('h23');
    await page.settle();
    expect(input().value).toBe('21:05');
    page.host.locale.set('fa-IR');
    page.host.dir.set('rtl');
    await page.settle();
    expect(input().value).toBe('۲۱:۰۵');
    expect(getComputedStyle(input()).textAlign).toMatch(/right|start|match-parent/);
    page.host.value.set(null);
    await page.settle();
    expect(input().value).toBe('');
    await expectAccessible();
  });

  it('reads what is typed, and tidies it afterwards', async () => {
    const page = await Page.open(Host);
    await type(page, '930p');
    expect(page.host.value()).toBe('21:30');
    expect(input().value).toBe('930p');
    await userEvent.tab();
    await page.settle();
    expect(input().value).toBe('9:30 PM');
  });

  it('keeps a text that is no time, until the app says something else', async () => {
    const page = await Page.open(Host, (host) => host.value.set('09:00'));
    await type(page, 'soon');
    await userEvent.tab();
    await page.settle();
    expect(page.host.value()).toBeNull();
    expect(input().value).toBe('soon');
    page.host.value.set('10:00');
    await page.settle();
    expect(input().value).toBe('10:00 AM');
    page.host.value.set(null);
    await page.settle();
    expect(input().value).toBe('');
  });

  it('goes on in steps, within its limits', async () => {
    const page = await Page.open(Host, (host) => {
      host.value.set('09:20');
      host.min.set('08:00');
      host.max.set('10:00');
    });
    await type(page, '{ArrowUp}');
    expect(page.host.value()).toBe('09:30');
    expect(input().value).toBe('9:30 AM');
    await page.press('{ArrowDown}{ArrowDown}');
    expect(page.host.value()).toBe('09:00');
    page.host.step.set(45);
    await page.settle();
    // Counted from the first time.
    await page.press('{ArrowUp}');
    expect(page.host.value()).toBe('09:30');
    await page.press('{ArrowUp}{ArrowUp}');
    expect(page.host.value()).toBe('10:00');
    page.host.readonly.set(true);
    await page.settle();
    await page.press('{ArrowDown}');
    expect(page.host.value()).toBe('10:00');
  });

  it('starts at the time that it is when it is empty', async () => {
    const page = await Page.open(Host, (host) => host.step.set(60));
    const before = new Date().getHours();
    await type(page, '{ArrowUp}');
    const hours = [before, new Date().getHours()].map((hour) => String(hour).padStart(2, '0'));
    expect(hours.map((hour) => `${hour}:00`)).toContain(page.host.value());
  });

  it('takes the language, the hours and the step from the settings', async () => {
    @Component({
      imports: [BsTimeInput],
      template: `<input bsTimeInput aria-label="Time" value="21:05" />`,
    })
    class Plain {}
    TestBed.configureTestingModule({
      providers: [provideBsConfig({ timeInput: { locale: 'en-GB', hourCycle: 'h12', step: 5 } })],
    });
    const page = await Page.open(Plain);
    expect(input().value).toBe('9:05 pm');
    await type(page, '{ArrowUp}');
    expect(input().value).toBe('9:10 pm');
  });
});

describe('<bs-time-input>', () => {
  it('opens a list at the chosen time, and gives focus back', async () => {
    const page = await Page.open(FieldHost);
    expect(items()).toEqual([]);
    await page.click(button());
    expect(items().length).toBe(19);
    expect(text(items()[0])).toBe('08:00');
    expect(text(document.activeElement)).toBe('09:00');
    expect(document.activeElement!.closest('.menu.my-list')).not.toBeNull();
    expect(items().every((one) => one.matches('.my-time'))).toBe(true);
    await expectAccessible();
    await page.press('{ArrowDown}{Enter}');
    expect(page.host.value()).toBe('09:30');
    expect(input().value).toBe('09:30');
    expect(document.activeElement).toBe(button());

    await page.click(button());
    expect(text(document.activeElement)).toBe('09:30');
    expect(document.activeElement!.getAttribute('aria-current')).toBe('true');
  });

  it('marks the chosen time in the list, however it is written', async () => {
    const page = await Page.open(FieldHost, (host) => host.value.set('09:30:00'));
    await page.click(button());
    expect(text(document.activeElement)).toBe('09:30');
    expect(document.activeElement!.getAttribute('aria-current')).toBe('true');
  });

  it('opens with Alt and an arrow, too', async () => {
    const page = await Page.open(FieldHost);
    input().focus();
    await page.press('{Alt>}{ArrowDown}{/Alt}');
    expect(text(document.activeElement)).toBe('09:00');
    await page.press('{Escape}');
    expect(items()).toEqual([]);
    expect(page.host.value()).toBe('09:20');
  });

  it('can do without the list, and be turned off', async () => {
    const page = await Page.open(FieldHost, (host) => host.disabled.set(true));
    expect(button().disabled).toBe(true);
    expect(input().disabled).toBe(true);
    page.host.showList.set(false);
    await page.settle();
    expect(button()).toBeNull();
  });

  it('reads out the steps', async () => {
    const page = await Page.open(FieldHost);
    await type(page, '{ArrowUp}');
    expect(text(el('[role=status]'))).toBe('09:30');
    expect(page.host.value()).toBe('09:30');
  });
});

const INPUTS = 'aria-label="Time" locale="en-GB" minTime="08:00" maxTime="17:00"';

abstract class FormHost {
  readonly isField = signal(false);
  abstract read(): string | null;
  abstract write(value: string | null): void;
  abstract errors(): string[];
}

@Component({
  imports: [BsTimeField, BsTimeInput, ReactiveFormsModule],
  template: `
    <form>
      @if (isField()) {
        <bs-time-input ${INPUTS} [formControl]="control" />
      } @else {
        <input bsTimeInput ${INPUTS} [formControl]="control" />
      }
      <button type="reset">Reset</button>
    </form>
  `,
})
class ReactiveHost extends FormHost {
  readonly control = new FormControl<string | null>('09:00');
  read = () => this.control.value;
  write = (value: string | null) => this.control.setValue(value);
  errors = () => Object.keys(this.control.errors ?? {});
}

@Component({
  imports: [BsTimeField, BsTimeInput, FormsModule],
  template: `
    @if (isField()) {
      <bs-time-input ${INPUTS} [(ngModel)]="value" />
    } @else {
      <input bsTimeInput ${INPUTS} [(ngModel)]="value" />
    }
  `,
})
class NgModelHost extends FormHost {
  readonly value = signal<string | null>('09:00');
  readonly model = viewChild.required(NgModel);
  read = () => this.value();
  write = (value: string | null) => this.value.set(value);
  errors = () => Object.keys(this.model().errors ?? {});
}

@Component({
  imports: [BsTimeField, BsTimeInput, FormField],
  template: `
    @if (isField()) {
      <bs-time-input ${INPUTS} [formField]="fields.time" />
    } @else {
      <input bsTimeInput ${INPUTS} [formField]="fields.time" />
    }
  `,
})
class SignalHost extends FormHost {
  readonly model = signal<{ time: string | null }>({ time: '09:00' });
  readonly fields = form(this.model);
  read = () => this.model().time;
  write = (time: string | null) => this.model.set({ time });
  errors = () =>
    this.fields
      .time()
      .errors()
      .map(({ kind }) => kind);
}

describe.each([
  ['input[bsTimeInput]', false],
  ['<bs-time-input>', true],
])('%s in a form', (_, isField) => {
  it.each([
    ['reactive', ReactiveHost],
    ['ngModel', NgModelHost],
    ['signal', SignalHost],
  ] as [string, Type<FormHost>][])('%s: tells what is wrong', async (_, formHost) => {
    const page = await Page.open(formHost, (host) => host.isField.set(isField));
    expect(input().value).toBe('09:00');
    expect(page.host.errors()).toEqual([]);
    await type(page, '7:30');
    expect(page.host.read()).toBe('07:30');
    expect(page.host.errors()).toEqual(['bsTimeMin']);
    await type(page, '18');
    expect(page.host.errors()).toEqual(['bsTimeMax']);
    await type(page, 'late');
    expect(page.host.read()).toBeNull();
    expect(page.host.errors()).toEqual(['bsTimeInvalid']);
    // Still nothing for the form, but another thing for the field.
    await type(page, '{Backspace}');
    expect(page.host.errors()).toEqual([]);
    page.host.write('10:15');
    await page.settle();
    expect(input().value).toBe('10:15');
    expect(page.host.errors()).toEqual([]);
  });

  it.each([
    ['reactive', ReactiveHost],
    ['signal', SignalHost],
  ] as [string, Type<FormHost>][])(
    '%s: drops a wrong text when the form sets no value',
    async (name, formHost) => {
      const page = await Page.open(formHost, (host) => host.isField.set(isField));
      await type(page, 'late');
      if (name === 'reactive') page.host.write(null);
      else (page.host as SignalHost).fields().reset({ time: null });
      await page.settle();
      expect(input().value).toBe('');
      expect(page.host.errors()).toEqual([]);
    },
  );

  it('is empty after a reset', async () => {
    const page = await Page.open(ReactiveHost, (host) => host.isField.set(isField));
    await type(page, 'late');
    await page.click('[type=reset]');
    await new Promise((resolve) => setTimeout(resolve));
    await page.settle();
    expect(input().value).toBe('');
    expect(page.host.errors()).toEqual([]);
  });
});
