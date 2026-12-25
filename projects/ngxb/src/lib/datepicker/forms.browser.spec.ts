import { Component, signal, Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { disabled, form, FormField } from '@angular/forms/signals';
import { userEvent } from 'vitest/browser';
import { cal, freezeToday, render } from '../../../testing/datepicker';
import type { BsCalendarInput, BsDateStruct } from './calendars/calendar';
import { BsCalendarGregorian } from './calendars/gregorian';
import { BsCalendarJalali } from './calendars/jalali';
import { BsDatepicker } from './datepicker';
import type { BsDateRange, BsDayInfo } from './datepicker-base';

/** The same calendar behind each of Angular's forms APIs. */
abstract class FormHost {
  readonly min = signal<string | null>(null);
  readonly max = signal<string | null>(null);
  readonly markDisabled = signal<((date: unknown, info: BsDayInfo<string>) => boolean) | null>(
    null,
  );
  abstract read(): string | null;
  abstract write(value: string | null): void;
  abstract disable(): void;
  abstract errors(): string[];
  abstract touched(): boolean;
}

const INPUTS = `[minDate]="min()" [maxDate]="max()" [markDisabled]="markDisabled()" locale="en"`;

@Component({
  imports: [BsDatepicker, ReactiveFormsModule],
  template: `<bs-datepicker [formControl]="control" ${INPUTS} /><button id="after">After</button>`,
})
class ReactiveHost extends FormHost {
  readonly control = new FormControl<string | null>(null);
  read = () => this.control.value;
  write = (value: string | null) => this.control.setValue(value);
  disable = () => this.control.disable();
  errors = () => Object.keys(this.control.errors ?? {});
  touched = () => this.control.touched;
}

@Component({
  imports: [BsDatepicker, FormsModule],
  template: `
    <bs-datepicker #ref="ngModel" [(ngModel)]="model" [disabled]="off()" ${INPUTS} />
    <button id="after">After</button>
    <span id="errors">{{ keys(ref.errors) }}</span>
    <span id="touched">{{ ref.touched }}</span>
  `,
})
class NgModelHost extends FormHost {
  readonly model = signal<string | null>(null);
  readonly off = signal(false);
  keys = (errors: object | null) => Object.keys(errors ?? {}).join();
  read = () => this.model();
  write = (value: string | null) => this.model.set(value);
  disable = () => this.off.set(true);
  errors = () => {
    const text = document.querySelector('#errors')!.textContent!;
    return text ? text.split(',') : [];
  };
  touched = () => document.querySelector('#touched')!.textContent === 'true';
}

@Component({
  imports: [BsDatepicker, FormField],
  template: `<bs-datepicker [formField]="fields.date" ${INPUTS} /><button id="after">
      After
    </button>`,
})
class SignalHost extends FormHost {
  readonly model = signal<{ date: string | null }>({ date: null });
  readonly off = signal(false);
  readonly fields = form(this.model, (path) => disabled(path.date, () => this.off()));
  read = () => this.model().date;
  write = (date: string | null) => this.model.set({ date });
  disable = () => this.off.set(true);
  errors = () =>
    this.fields
      .date()
      .errors()
      .map((error) => (error.kind === 'compat' || !error.kind ? 'unknown' : error.kind));
  touched = () => this.fields.date().touched();
}

const FORMS: [string, Type<FormHost>][] = [
  ['reactive', ReactiveHost],
  ['ngModel', NgModelHost],
  ['signal', SignalHost],
];

describe('datepicker forms', () => {
  freezeToday();

  it.each(FORMS)('%s: writes in, reads out and disables', async (_, type) => {
    const fixture = await render(type);
    const host = fixture.componentInstance;
    host.write('2026-12-10');
    await fixture.whenStable();
    expect(cal.marked('data-vc-date-selected')).toEqual(['2026-12-10']);
    cal.day('2026-12-11').click();
    await fixture.whenStable();
    expect(host.read()).toBe('2026-12-11');
    host.disable();
    await fixture.whenStable();
    expect(cal.day('2026-12-12').ariaDisabled).toBe('true');
    expect(document.querySelector('bs-datepicker')!.ariaDisabled).toBe('true');
    cal.day('2026-12-12').click();
    expect(host.read()).toBe('2026-12-11');
  });

  it.each(FORMS)('%s: reports values outside the limits or disabled', async (_, type) => {
    const fixture = await render(type);
    const host = fixture.componentInstance;
    host.min.set('2026-12-05');
    host.max.set('2026-12-20');
    host.markDisabled.set((_, { value }) => value === '2026-12-10');
    for (const [value, errors] of [
      ['2026-12-04', ['bsDateMin']],
      ['2026-12-21', ['bsDateMax']],
      ['2026-12-10', ['bsDateDisabled']],
      ['2026-12-11', []],
      [null, []],
    ] as const) {
      host.write(value);
      await fixture.whenStable();
      await fixture.whenStable();
      expect(host.errors(), String(value)).toEqual(errors);
    }
  });

  it.each(FORMS)('%s: validates again when a limit changes', async (_, type) => {
    const fixture = await render(type);
    const host = fixture.componentInstance;
    host.write('2026-12-10');
    await fixture.whenStable();
    for (const change of [
      () => host.min.set('2026-12-11'),
      () => {
        host.min.set(null);
        host.max.set('2026-12-09');
      },
      () => {
        host.max.set(null);
        host.markDisabled.set(() => true);
      },
    ]) {
      change();
      await fixture.whenStable();
      await fixture.whenStable();
      expect(host.errors().length).toBe(1);
    }
  });

  it.each(FORMS)('%s: validates again when data inside markDisabled changes', async (_, type) => {
    const fixture = await render(type);
    const host = fixture.componentInstance;
    const holidays = signal<string[]>([]);
    host.markDisabled.set((_, { value }) => holidays().includes(value));
    host.write('2026-12-10');
    await fixture.whenStable();
    expect(host.errors()).toEqual([]);
    for (const [dates, errors] of [
      [['2026-12-10'], ['bsDateDisabled']],
      [[], []],
    ]) {
      holidays.set(dates);
      await fixture.whenStable();
      await fixture.whenStable();
      expect(host.errors()).toEqual(errors);
    }
  });

  it.each(FORMS)('%s: is touched only when focus leaves the calendar', async (_, type) => {
    const fixture = await render(type);
    const host = fixture.componentInstance;
    cal.day('2026-12-10').focus();
    cal.button('month').focus();
    await userEvent.keyboard('{Enter}');
    await fixture.whenStable();
    await userEvent.keyboard('{ArrowUp}{Enter}');
    await fixture.whenStable();
    await userEvent.keyboard('{PageDown}');
    await fixture.whenStable();
    expect(host.touched()).toBe(false);
    document.querySelector<HTMLElement>('#after')!.focus();
    await fixture.whenStable();
    expect(host.touched()).toBe(true);
  });

  it('gives the limits and the value with each error', async () => {
    const fixture = await render(ReactiveHost);
    const { control, min, max } = fixture.componentInstance;
    control.setValue('2026-12-10');
    min.set('2026-12-11');
    await fixture.whenStable();
    expect(control.errors).toEqual({ bsDateMin: { min: '2026-12-11', actual: '2026-12-10' } });
    min.set(null);
    max.set('2026-12-09');
    await fixture.whenStable();
    expect(control.errors).toEqual({ bsDateMax: { max: '2026-12-09', actual: '2026-12-10' } });
  });

  it('does not emit extra form values while starting up', async () => {
    const fixture = TestBed.createComponent(ReactiveHost);
    const changes = vi.fn();
    fixture.componentInstance.control.valueChanges.subscribe(changes);
    fixture.componentInstance.min.set('2026-12-01');
    await fixture.whenStable();
    changes.mockClear();
    cal.day('2026-12-10').click();
    await fixture.whenStable();
    expect(changes.mock.calls).toEqual([['2026-12-10']]);
  });

  it('validates again when a rule about the date on screen meets another calendar', async () => {
    @Component({
      imports: [BsDatepicker, ReactiveFormsModule],
      template: `<bs-datepicker
        [formControl]="control"
        [calendar]="calendar()"
        [markDisabled]="isFirst"
      />`,
    })
    class RuleHost {
      readonly control = new FormControl('2026-12-01');
      readonly calendar = signal<BsCalendarInput>(BsCalendarGregorian);
      readonly isFirst = (date: BsDateStruct) => date.day === 1;
    }
    const fixture = await render(RuleHost);
    const { control, calendar } = fixture.componentInstance;
    expect(control.errors).toEqual({ bsDateDisabled: true });
    calendar.set(BsCalendarJalali);
    await fixture.whenStable();
    expect(control.errors).toBeNull();
  });

  it('emits once when a new value is a disabled day', async () => {
    const fixture = await render(ReactiveHost);
    const { control, markDisabled } = fixture.componentInstance;
    markDisabled.set((_, { value }) => value === '2026-12-10');
    await fixture.whenStable();
    const changes = vi.fn();
    control.valueChanges.subscribe(changes);
    control.setValue('2026-12-10');
    await fixture.whenStable();
    expect(changes.mock.calls).toEqual([['2026-12-10']]);
  });

  describe('ranges', () => {
    @Component({
      imports: [BsDatepicker, ReactiveFormsModule],
      template: `<bs-datepicker mode="range" [formControl]="control" [markDisabled]="off" />`,
    })
    class RangeHost {
      readonly control = new FormControl<BsDateRange<string> | null>(null);
      readonly off = (_: unknown, { value }: BsDayInfo<string>) => value === '2026-12-12';
    }

    it('checks only the ends against markDisabled', async () => {
      const { control } = (await render(RangeHost)).componentInstance;
      control.setValue({ start: '2026-12-10', end: '2026-12-14' });
      expect(control.errors).toBeNull();
      control.setValue({ start: '2026-12-12', end: '2026-12-14' });
      expect(control.errors).toEqual({ bsDateDisabled: true });
      control.setValue({ start: '2026-12-10', end: '2026-12-12' });
      expect(control.errors).toEqual({ bsDateDisabled: true });
    });

    it('reaches the form only when complete', async () => {
      const fixture = await render(RangeHost);
      const { control } = fixture.componentInstance;
      cal.day('2026-12-10').click();
      await fixture.whenStable();
      expect(control.value).toBeNull();
      expect(control.dirty).toBe(false);
      cal.day('2026-12-14').click();
      expect(control.value).toEqual({ start: '2026-12-10', end: '2026-12-14' });
    });
  });

  it('gives an empty array in multiple mode, also when the form holds null', async () => {
    @Component({
      imports: [BsDatepicker, ReactiveFormsModule],
      template: `<bs-datepicker #picker mode="multiple" [formControl]="control" />
        <button id="clear" (click)="picker.clear()">Clear</button>`,
    })
    class MultipleHost {
      readonly control = new FormControl<string[] | null>(null);
    }
    const fixture = await render(MultipleHost);
    const { control } = fixture.componentInstance;
    cal.day('2026-12-10').click();
    expect(control.value).toEqual(['2026-12-10']);
    control.setValue(null);
    document.querySelector<HTMLElement>('#clear')!.click();
    expect(control.value).toEqual([]);
  });
});
