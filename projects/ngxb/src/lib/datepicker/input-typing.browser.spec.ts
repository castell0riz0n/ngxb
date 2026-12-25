import { Component, signal, Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { form, FormField } from '@angular/forms/signals';
import { userEvent } from 'vitest/browser';
import { freezeToday, render } from '../../../testing/datepicker';
import { BsCalendarInput } from './calendars/calendar';
import { BsCalendarGregorian } from './calendars/gregorian';
import { BsCalendarJalali } from './calendars/jalali';
import type { BsDateRange } from './datepicker-base';
import { BsInputDatepicker } from './input-datepicker';

const field = () => document.querySelector<HTMLInputElement>('input')!;
const after = () => document.querySelector<HTMLButtonElement>('#after')!;

@Component({
  imports: [BsInputDatepicker, ReactiveFormsModule],
  template: `
    <input
      bsDatepicker
      [formControl]="control"
      [calendar]="calendar()"
      [locale]="locale()"
      [format]="format()"
      [maxDate]="max()"
      [showOnFocus]="false"
    />
    <button id="after">After</button>
  `,
})
class Host {
  readonly control = new FormControl<string | null>(null);
  readonly calendar = signal<BsCalendarInput>(BsCalendarJalali);
  readonly locale = signal('fa');
  readonly format = signal<string | undefined>(undefined);
  readonly max = signal<string | null>(null);
}

describe('input[bsDatepicker] text', () => {
  freezeToday();

  it('waits for blur when the form asks for that, also with a disabled day', async () => {
    @Component({
      imports: [BsInputDatepicker, ReactiveFormsModule],
      template: `<input bsDatepicker [formControl]="control" [markDisabled]="rule" />
        <button id="after">After</button>`,
    })
    class BlurHost {
      readonly control = new FormControl<string | null>(null, { updateOn: 'blur' });
      readonly rule = () => true;
    }
    const fixture = await render(BlurHost);
    const { control } = fixture.componentInstance;
    const changes = vi.fn();
    control.valueChanges.subscribe(changes);
    await userEvent.fill(field(), '2026/12/10');
    await fixture.whenStable();
    expect(changes).not.toHaveBeenCalled();
    after().focus();
    await fixture.whenStable();
    expect(changes.mock.calls).toEqual([['2026-12-10']]);
    expect(control.errors).toEqual({ bsDateDisabled: true });
  });

  it('refuses a year that the stored format cannot hold', async () => {
    const fixture = await render(Host);
    const { control } = fixture.componentInstance;
    await userEvent.fill(field(), '9999/01/01');
    await fixture.whenStable();
    expect(control.value).toBeNull();
    expect(control.errors).toEqual({ bsDateInvalid: { text: '9999/01/01' } });
  });

  it('shows the value in the calendar, locale and format on screen', async () => {
    const fixture = await render(Host);
    const { control, calendar, locale, format } = fixture.componentInstance;
    control.setValue('2026-12-25');
    await fixture.whenStable();
    expect(field().value).toBe('۱۴۰۵/۱۰/۰۴');
    locale.set('en');
    await fixture.whenStable();
    expect(field().value).toBe('1405/10/04');
    calendar.set(BsCalendarGregorian);
    format.set('D MMM YYYY');
    await fixture.whenStable();
    expect(field().value).toBe('25 Dec 2026');
    expect(control.value).toBe('2026-12-25');
    expect(control.dirty).toBe(false);
  });

  it('parses while typing without touching the text, and tidies it on leaving', async () => {
    const fixture = await render(Host);
    const { control } = fixture.componentInstance;
    await userEvent.type(field(), '1405-10-4');
    await fixture.whenStable();
    expect(control.value).toBe('2026-12-25');
    expect(field().value).toBe('1405-10-4');
    after().focus();
    await fixture.whenStable();
    expect(field().value).toBe('۱۴۰۵/۱۰/۰۴');
    expect(control.touched).toBe(true);
  });

  it('keeps the caret where the user types', async () => {
    const fixture = await render(Host);
    fixture.componentInstance.control.setValue('2026-12-25');
    await fixture.whenStable();
    field().focus();
    field().setSelectionRange(4, 4);
    await userEvent.keyboard('{Backspace}');
    await fixture.whenStable();
    expect(field().value).toBe('۱۴۰/۱۰/۰۴');
    expect(field().selectionStart).toBe(3);
  });

  it('keeps invalid text, empties the value and reports it', async () => {
    const fixture = await render(Host);
    const { control } = fixture.componentInstance;
    control.setValue('2026-12-25');
    await fixture.whenStable();
    await userEvent.fill(field(), '1404/12/30');
    after().focus();
    await fixture.whenStable();
    expect(field().value).toBe('1404/12/30');
    expect(control.value).toBeNull();
    expect(control.errors).toEqual({ bsDateInvalid: { text: '1404/12/30' } });
  });

  it('reports invalid text typed into an empty field', async () => {
    const fixture = await render(Host);
    const { control } = fixture.componentInstance;
    await userEvent.type(field(), 'x');
    expect(control.errors).toEqual({ bsDateInvalid: { text: 'x' } });
    await userEvent.clear(field());
    expect(control.errors).toBeNull();
    expect(control.value).toBeNull();
  });

  it('keeps a real date that is not allowed and says why', async () => {
    const fixture = await render(Host);
    const { control, max } = fixture.componentInstance;
    max.set('2026-12-20');
    await fixture.whenStable();
    await userEvent.fill(field(), '1405/10/04');
    expect(control.value).toBe('2026-12-25');
    expect(Object.keys(control.errors!)).toEqual(['bsDateMax']);
  });

  it('removes invalid text and its error when the form is reset', async () => {
    const fixture = await render(Host);
    const { control } = fixture.componentInstance;
    await userEvent.fill(field(), 'nonsense');
    await fixture.whenStable();
    control.reset();
    await fixture.whenStable();
    expect(field().value).toBe('');
    expect(control.errors).toBeNull();
  });

  it('keeps invalid text when the calendar or locale changes', async () => {
    const fixture = await render(Host);
    await userEvent.fill(field(), 'nonsense');
    fixture.componentInstance.calendar.set(BsCalendarGregorian);
    fixture.componentInstance.locale.set('en');
    await fixture.whenStable();
    expect(field().value).toBe('nonsense');
  });

  it('follows a disabled form control', async () => {
    const fixture = await render(Host);
    fixture.componentInstance.control.disable();
    await fixture.whenStable();
    expect(field().disabled).toBe(true);
  });

  it('shows ranges and lists as text that cannot be typed', async () => {
    @Component({
      imports: [BsInputDatepicker],
      template: `
        <input bsDatepicker mode="range" [(value)]="range" locale="en" />
        <input bsDatepicker mode="multiple" [(value)]="list" locale="en" />
      `,
    })
    class SeveralHost {
      readonly range = signal<BsDateRange<string> | null>({
        start: '2026-12-08',
        end: '2026-12-10',
      });
      readonly list = signal(['2026-12-08', '2026-12-10']);
    }
    await render(SeveralHost);
    const [range, list] = document.querySelectorAll('input');
    expect(range.value).toBe('2026/12/08 – 2026/12/10');
    expect(list.value).toBe('2026/12/08, 2026/12/10');
    expect(range.readOnly && list.readOnly).toBe(true);
  });

  it('a value set from outside replaces invalid text', async () => {
    @Component({
      imports: [BsInputDatepicker],
      template: `<input bsDatepicker [(value)]="value" locale="en" [showOnFocus]="false" />`,
    })
    class ValueHost {
      readonly value = signal<string | null>(null);
    }
    const fixture = await render(ValueHost);
    await userEvent.fill(field(), 'nonsense');
    fixture.componentInstance.value.set('2026-12-10');
    await fixture.whenStable();
    expect(field().value).toBe('2026/12/10');
  });

  const NOW = 'bsDatepicker locale="en" [showOnFocus]="false"';

  @Component({
    imports: [BsInputDatepicker, FormsModule],
    template: `<input ${NOW} [(ngModel)]="model" #ref="ngModel" />
      <p>{{ ref.invalid }}</p>`,
  })
  class NgModelHost {
    readonly model = signal<string | null>('2026-12-10');
    read = () => this.model();
    invalid = () => document.querySelector('p')!.textContent === 'true';
  }

  @Component({
    imports: [BsInputDatepicker, FormField],
    template: `<input ${NOW} [formField]="fields.date" />`,
  })
  class SignalHost {
    readonly model = signal<{ date: string | null }>({ date: '2026-12-10' });
    readonly fields = form(this.model);
    read = () => this.model().date;
    invalid = () => this.fields.date().invalid();
  }

  it.each<[string, Type<{ read(): string | null; invalid(): boolean }>]>([
    ['ngModel', NgModelHost],
    ['Signal Forms', SignalHost],
  ])('works with %s', async (_, type) => {
    const fixture = TestBed.createComponent(type);
    await fixture.whenStable();
    await fixture.whenStable();
    expect(field().value).toBe('2026/12/10');
    await userEvent.fill(field(), '2026/12/11');
    await fixture.whenStable();
    expect(fixture.componentInstance.read()).toBe('2026-12-11');
    expect(fixture.componentInstance.invalid()).toBe(false);
    await userEvent.fill(field(), 'nonsense');
    await fixture.whenStable();
    expect(fixture.componentInstance.read()).toBeNull();
    expect(fixture.componentInstance.invalid()).toBe(true);
    expect(field().value).toBe('nonsense');
  });

  it('is emptied by a reset button', async () => {
    @Component({
      imports: [BsInputDatepicker],
      template: `<form>
        <input bsDatepicker locale="en" [(value)]="date" /><button type="reset">Reset</button>
      </form>`,
    })
    class Plain {
      readonly date = signal<string | null>('2026-12-25');
    }
    const fixture = await render(Plain);
    expect(document.querySelector('input')!.value).toBe('2026/12/25');
    document.querySelector('button')!.click();
    await vi.waitFor(() => expect(fixture.componentInstance.date()).toBeNull());
    await fixture.whenStable();
    expect(document.querySelector('input')!.value).toBe('');
  });

  it('shows the date that a form goes back to', async () => {
    @Component({
      imports: [BsInputDatepicker, ReactiveFormsModule],
      template: `<form [formGroup]="group">
        <input bsDatepicker locale="en" formControlName="date" /><button type="reset">Reset</button>
      </form>`,
    })
    class WithDefault {
      readonly group = new FormGroup({
        date: new FormControl('2026-12-25', { nonNullable: true }),
      });
    }
    const fixture = await render(WithDefault);
    document.querySelector('button')!.click();
    await new Promise((resolve) => setTimeout(resolve, 20));
    await fixture.whenStable();
    expect(fixture.componentInstance.group.value.date).toBe('2026-12-25');
    expect(document.querySelector('input')!.value).toBe('2026/12/25');
  });

  it('Signal Forms: reset removes invalid text', async () => {
    const fixture = await render(SignalHost);
    await userEvent.fill(field(), 'nonsense');
    await fixture.whenStable();
    fixture.componentInstance.fields.date().reset(null);
    await fixture.whenStable();
    expect(field().value).toBe('');
    expect(fixture.componentInstance.invalid()).toBe(false);
  });
});
