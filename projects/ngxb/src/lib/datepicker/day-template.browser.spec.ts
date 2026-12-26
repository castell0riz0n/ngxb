import { Component, signal } from '@angular/core';
import { provideBsConfig } from '@whiteink/ngxb';
import { TestBed } from '@angular/core/testing';
import { page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { cal, freezeToday, render } from '../../../testing/datepicker';
import { BsCalendarInput } from './calendars/calendar';
import { BsCalendarGregorian } from './calendars/gregorian';
import { BsCalendarJalali } from './calendars/jalali';
import { BsDatepicker } from './datepicker';
import type { BsDateRange, BsDayInfo } from './datepicker-base';
import { BsCalendarFooter, BsDayContext, BsDayTemplate } from './day-template';
import { BsInputDatepicker } from './input-datepicker';

const content = (iso: string) => cal.day(iso).textContent!.trim();

describe('day template', () => {
  freezeToday();

  @Component({
    imports: [BsDatepicker, BsDayTemplate],
    template: `
      <ng-template
        #day
        bsDay
        let-date
        let-value="value"
        let-calendar="calendar"
        let-text="text"
        let-selected="selected"
        let-disabled="disabled"
        let-today="today"
        let-outside="outside"
        let-inRange="inRange"
        let-secondary="secondary"
        let-note="note"
      >
        <i>{{
          describe({
            $implicit: date,
            value,
            calendar,
            text,
            selected,
            disabled,
            today,
            outside,
            inRange,
            secondary,
            note,
          })
        }}</i>
      </ng-template>
      <bs-datepicker
        mode="range"
        locale="fa"
        [value]="value()"
        [calendar]="jalali"
        [secondaryCalendar]="secondary()"
        [markDisabled]="off"
        [dayTemplate]="day"
      />
    `,
  })
  class Host {
    readonly jalali = BsCalendarJalali;
    readonly secondary = signal<BsCalendarInput | undefined>(BsCalendarGregorian);
    readonly value = signal<BsDateRange<string> | null>({ start: '2026-12-26', end: '2026-12-28' });
    readonly off = (_: unknown, { value }: BsDayInfo<string>) => value === '2026-12-24';
    // The parameter type proves that the template's context is typed.
    describe(day: BsDayContext): string {
      const date = [day.$implicit.year, day.$implicit.month, day.$implicit.day].join('-');
      const flags = (['selected', 'disabled', 'today', 'outside', 'inRange'] as const).filter(
        (flag) => day[flag],
      );
      return [date, day.value, day.calendar.id, day.text, day.secondary?.day, ...flags].join(' ');
    }
  }

  it.each([true, false])('adds a note to the spoken name, with a template: %s', async (own) => {
    @Component({
      imports: [BsDatepicker, BsDayTemplate],
      template: `
        <ng-template #day bsDay let-text="text" let-note="note">{{ text }}|{{ note }}</ng-template>
        <bs-datepicker locale="en" [dayNote]="note" [dayTemplate]="own ? day : null" />
      `,
    })
    class NoteHost {
      readonly own = own;
      readonly note = (_: unknown, { value }: BsDayInfo<unknown>) =>
        value === '2026-12-25' ? '£61' : null;
    }
    await render(NoteHost);
    const day = (name: string) => page.getByRole('button', { name, exact: true }).query();
    expect(day('Friday 25 December 2026, £61')).toBe(cal.day('2026-12-25'));
    expect(day('Thursday 24 December 2026')).toBe(cal.day('2026-12-24'));
    expect(content('2026-12-25')).toBe(own ? '25|£61' : '25');
    expect(content('2026-12-24')).toBe(own ? '24|' : '24');
  });

  it('fills the day button and gets the full context', async () => {
    const fixture = await render(Host);
    const id = new BsCalendarJalali().id;
    expect(cal.day('2026-12-25').querySelector('i')).toBeTruthy();
    expect(content('2026-12-25')).toBe(`1405-10-4 2026-12-25 ${id} ۴ 25 today`);
    expect(content('2026-12-24')).toBe(`1405-10-3 2026-12-24 ${id} ۳ 24 disabled`);
    expect(content('2026-12-27')).toBe(`1405-10-6 2026-12-27 ${id} ۶ 27 selected inRange`);
    expect(cal.outsideDay('2027-01-21').textContent).toContain('outside');

    fixture.componentInstance.secondary.set(undefined);
    await fixture.whenStable();
    expect(content('2026-12-25')).toBe(`1405-10-4 2026-12-25 ${id} ۴  today`);
  });

  it('marks the days of a range while it is previewed', async () => {
    const fixture = await render(Host);
    cal.day('2026-12-29').click();
    cal.day('2026-12-31').focus();
    await fixture.whenStable();
    expect(content('2026-12-30')).toContain('inRange');
    expect(content('2026-12-30')).not.toContain('selected');
    expect(content('2027-01-01')).not.toContain('inRange');
  });

  it('works in the popup', async () => {
    @Component({
      imports: [BsInputDatepicker, BsDayTemplate],
      template: `
        <ng-template #day bsDay let-date let-today="today"
          >{{ date.day }}{{ today ? '!' : '' }}</ng-template
        >
        <input bsDatepicker #picker="bsDatepicker" [dayTemplate]="day" />
        <button (click)="picker.open()">Open</button>
      `,
    })
    class PopupHost {}
    const fixture = await render(PopupHost);
    fixture.nativeElement.querySelector('button').click();
    await fixture.whenStable();
    expect(content('2026-12-25')).toBe('25!');
  });
});

describe('footer template', () => {
  freezeToday();

  @Component({
    imports: [BsInputDatepicker, BsCalendarFooter],
    template: `
      <ng-template #footer bsCalendarFooter let-calendar>
        <button id="now" class="btn-outline" (click)="calendar.chooseToday()">Today</button>
        <button id="none" class="btn-outline" (click)="calendar.clear()">Clear</button>
      </ng-template>
      <input
        bsDatepicker
        #picker="bsDatepicker"
        aria-label="Day"
        [footerTemplate]="footer"
        [maxDate]="max()"
        [disabled]="isOff()"
        [(value)]="value"
      />
      <button id="open" (click)="picker.open()">Open</button>
    `,
  })
  class FooterHost {
    readonly value = signal<string | null>('2026-12-01');
    readonly max = signal<string | null>(null);
    readonly isOff = signal(false);
  }

  it('stands below the days, chooses today and empties the value', async () => {
    const fixture = await render(FooterHost);
    const press = async (id: string) => {
      document.querySelector<HTMLElement>(`#${id}`)!.click();
      await fixture.whenStable();
    };
    await press('open');
    await press('none');
    expect(fixture.componentInstance.value()).toBeNull();
    await expectAccessible();
    await press('now');
    expect(fixture.componentInstance.value()).toBe('2026-12-25');
  });

  it('can be reached with Tab and pressed with a real click', async () => {
    const fixture = await render(FooterHost);
    await userEvent.click(page.getByRole('textbox', { name: 'Day' }));
    await userEvent.keyboard('{ArrowDown}');
    const now = () => document.querySelector('#now');
    for (let i = 0; i < 8 && document.activeElement !== now(); i++) await userEvent.tab();
    expect(document.activeElement).toBe(now());
    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(fixture.componentInstance.value()).toBeNull();
    await userEvent.click(page.getByRole('button', { name: 'Today' }));
    expect(fixture.componentInstance.value()).toBe('2026-12-25');
  });

  it('neither chooses a day that is not allowed nor empties a field that is off', async () => {
    const fixture = await render(FooterHost);
    const { value, max, isOff } = fixture.componentInstance;
    max.set('2026-12-10');
    document.querySelector<HTMLElement>('#open')!.click();
    await fixture.whenStable();
    const [now, none] = ['#now', '#none'].map((id) => document.querySelector<HTMLElement>(id)!);
    now.click();
    expect(value()).toBe('2026-12-01');
    isOff.set(true);
    fixture.detectChanges();
    none.click();
    expect(value()).toBe('2026-12-01');
  });
});

describe('second calendar', () => {
  freezeToday();

  @Component({
    imports: [BsDatepicker],
    template: `
      <bs-datepicker
        locale="fa"
        [calendar]="jalali"
        [secondaryCalendar]="secondary()"
        [secondaryLocale]="locale()"
      />
    `,
  })
  class Host {
    readonly jalali = BsCalendarJalali;
    readonly secondary = signal<BsCalendarInput | undefined>(BsCalendarGregorian);
    readonly locale = signal<string | undefined>(undefined);
  }

  it('shows a second number in the end corner and adds the date to the name', async () => {
    const fixture = await render(Host);
    const day = cal.day('2026-12-25');
    const small = day.querySelector('small')!;
    expect(small.textContent!.trim()).toBe('25');
    expect(small.ariaHidden).toBe('true');
    expect(day.textContent!.replace(/\s/g, '')).toBe('۴25');
    expect(day.ariaLabel).toBe('جمعه ۴ دی ۱۴۰۵, Friday 25 December 2026');

    const corner = () => {
      const outer = day.getBoundingClientRect();
      const inner = small.getBoundingClientRect();
      expect(outer.bottom - inner.bottom).toBeLessThan(4);
      return { left: inner.left - outer.left, right: outer.right - inner.right };
    };
    expect(corner().right).toBeLessThan(4);
    fixture.nativeElement.dir = 'rtl';
    expect(corner().left).toBeLessThan(4);

    fixture.componentInstance.locale.set('de');
    await fixture.whenStable();
    expect(day.ariaLabel).toBe('جمعه ۴ دی ۱۴۰۵, Freitag 25 Dezember 2026');
    fixture.componentInstance.secondary.set(undefined);
    await fixture.whenStable();
    expect(day.querySelector('small')).toBeNull();
    expect(day.ariaLabel).toBe('جمعه ۴ دی ۱۴۰۵');
  });

  it('puts the second number below the first', async () => {
    const fixture = await render(Host);
    for (const dir of ['ltr', 'rtl']) {
      fixture.nativeElement.dir = dir;
      for (const iso of ['2026-12-31', '2027-01-20']) {
        const day = cal.day(iso);
        const small = day.querySelector('small')!.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(
          [...day.childNodes].find((node) => node instanceof Text && node.data.trim())!,
        );
        const main = range.getBoundingClientRect();
        expect(small.top, `${dir} ${iso}`).toBeGreaterThanOrEqual(main.bottom - 1);
      }
    }
  });

  it('can be set for the whole app', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideBsConfig({
          datepicker: { secondaryCalendar: BsCalendarJalali, secondaryLocale: 'fa' },
        }),
      ],
    });
    @Component({ imports: [BsDatepicker], template: `<bs-datepicker locale="en" />` })
    class ConfigHost {}
    await render(ConfigHost);
    expect(cal.day('2026-12-25').querySelector('small')!.textContent!.trim()).toBe('۴');
  });
});
