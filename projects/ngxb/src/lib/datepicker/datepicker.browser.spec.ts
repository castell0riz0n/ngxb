import {
  AfterViewInit,
  Component,
  makeStateKey,
  signal,
  TransferState,
  viewChild,
} from '@angular/core';
import { provideBsConfig, provideBsScopedConfig } from '@whiteink/ngxb';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { cal, freezeToday, render } from '../../../testing/datepicker';
import { BsCalendarInput, BsDateStruct } from './calendars/calendar';
import { BsCalendarGregorian } from './calendars/gregorian';
import { BsCalendarHebrew } from './calendars/hebrew';
import { BsCalendarHijri } from './calendars/hijri';
import { BsCalendarJalali } from './calendars/jalali';
import { BsDatepicker } from './datepicker';
import type { BsDateRange, BsDayInfo } from './datepicker-base';
import { BsInputDatepicker } from './input-datepicker';

@Component({
  imports: [BsDatepicker],
  template: `
    <bs-datepicker
      #picker
      [(value)]="value"
      (valueChange)="emitted($event)"
      [calendar]="calendar()"
      [locale]="locale()"
      [minDate]="min()"
      [maxDate]="max()"
      [markDisabled]="markDisabled()"
      [displayMonths]="displayMonths()"
      [outsideDays]="outsideDays()"
      [firstDayOfWeek]="firstDayOfWeek()"
      [disabled]="disabled()"
    />
    <button type="button" id="clear" (click)="picker.clear()">Clear</button>
    <button type="button" id="go" (click)="picker.navigateTo('2030-05-06')">Go</button>
  `,
})
class SingleHost {
  readonly value = signal<string | null>(null);
  readonly calendar = signal<BsCalendarInput>(BsCalendarGregorian);
  readonly locale = signal('en');
  readonly min = signal<string | null>(null);
  readonly max = signal<string | null>(null);
  readonly markDisabled = signal<((date: BsDateStruct, info: BsDayInfo<string>) => boolean) | null>(
    null,
  );
  readonly displayMonths = signal(1);
  readonly outsideDays = signal<'visible' | 'hidden'>('visible');
  readonly firstDayOfWeek = signal<number | undefined>(undefined);
  readonly disabled = signal(false);
  readonly emitted = vi.fn<(value: string | null) => void>();
}

@Component({
  imports: [BsDatepicker],
  template: `
    <bs-datepicker
      mode="range"
      [(value)]="value"
      (valueChange)="emitted($event)"
      locale="en"
      [markDisabled]="markDisabled"
    />
  `,
})
class RangeHost {
  readonly value = signal<BsDateRange<string> | null>(null);
  readonly emitted = vi.fn<(value: BsDateRange<string> | null) => void>();
  readonly markDisabled = (_: BsDateStruct, { value }: BsDayInfo<string>) => value === '2026-12-12';
}

@Component({
  imports: [BsDatepicker],
  template: `<bs-datepicker mode="multiple" [(value)]="value" locale="en" />`,
})
class MultipleHost {
  readonly value = signal<string[]>([]);
}

@Component({
  imports: [BsDatepicker],
  template: `
    <bs-datepicker #picker [(value)]="value" locale="en" />
    {{ note(picker.today()) }}
  `,
})
class ServerHost implements AfterViewInit {
  readonly value = signal<string | null>(null);
  readonly picker = viewChild.required<BsDatepicker<string, string>>('picker');
  goTo: string | null = null;
  readonly seen: number[] = [];
  note(today: number): void {
    this.seen.push(today);
  }
  ngAfterViewInit(): void {
    if (this.goTo) this.picker().navigateTo(this.goTo);
  }
}

@Component({
  imports: [BsInputDatepicker],
  template: `<input bsDatepicker aria-label="Date" locale="en" />`,
})
class InputHost {}

describe('<bs-datepicker>', () => {
  freezeToday();

  describe('after a server on another day', () => {
    beforeEach(() =>
      TestBed.inject(TransferState).set(makeStateKey<number[]>('ngxb-today'), [2026, 10, 30]),
    );

    it('begins with the day of the server, then shows its own today and month', async () => {
      const { seen } = (await render(ServerHost)).componentInstance;
      expect(seen[seen.length - 1] - seen[0]).toBe(25);
      expect(cal.heading()).toBe('December 2026');
      expect(cal.marked('data-vc-date-today')).toEqual(['2026-12-25']);
    });

    it.each([
      ['a selected day', (host: ServerHost) => host.value.set('2026-11-12')],
      ['where the app went', (host: ServerHost) => (host.goTo = '2026-11-12')],
    ])('stays at %s', async (_, setup) => {
      await render(ServerHost, setup);
      expect(cal.heading()).toBe('November 2026');
    });
  });

  describe('after midnight', () => {
    /** Goes on by a minute, from half a minute before the end of a day. */
    const passMidnight = async (fixture: ComponentFixture<unknown>) => {
      vi.advanceTimersByTime(60_000);
      await fixture.whenStable();
    };
    const startAt = (day: number) =>
      vi.useFakeTimers({
        toFake: ['Date', 'setInterval', 'clearInterval'],
        now: new Date(2026, 11, day, 23, 59, 30),
      });

    it('marks the new day, and keeps the focus', async () => {
      startAt(25);
      const fixture = await render(SingleHost);
      expect(cal.marked('data-vc-date-today')).toEqual(['2026-12-25']);
      const button = cal.day('2026-12-10');
      button.focus();
      await passMidnight(fixture);
      expect(cal.marked('data-vc-date-today')).toEqual(['2026-12-26']);
      expect(document.activeElement).toBe(button);
    });

    it('goes on to the next month, also after a day in use', async () => {
      startAt(30);
      const fixture = await render(SingleHost);
      cal.day('2026-12-10').focus();
      await passMidnight(fixture);
      cal.day('2026-12-10').blur();
      vi.setSystemTime(new Date(2026, 11, 31, 23, 59, 30));
      await passMidnight(fixture);
      expect(cal.heading()).toBe('January 2027');
      expect(cal.marked('data-vc-date-today')).toEqual(['2027-01-01']);
    });

    it('does not take the month away from who has the focus in it', async () => {
      startAt(31);
      const fixture = await render(SingleHost);
      const button = cal.day('2026-12-10');
      button.focus();
      await passMidnight(fixture);
      expect(cal.heading()).toBe('December 2026');
      expect(document.activeElement).toBe(button);
    });

    it('does not take the month away from a range that is half chosen', async () => {
      startAt(31);
      const fixture = await render(RangeHost);
      cal.day('2026-12-10').click();
      (document.activeElement as HTMLElement).blur();
      await passMidnight(fixture);
      expect(cal.heading()).toBe('December 2026');
    });

    it('does not take the month away from an open popup', async () => {
      startAt(31);
      const fixture = await render(InputHost);
      document.querySelector('input')!.click();
      await fixture.whenStable();
      expect(cal.heading()).toBe('December 2026');
      await passMidnight(fixture);
      expect(cal.heading()).toBe('December 2026');
    });
  });

  describe('what it shows', () => {
    it('renders the current month with today marked', async () => {
      await render(SingleHost);
      expect(cal.heading()).toBe('December 2026');
      expect(cal.marked('data-vc-date-today')).toEqual(['2026-12-25']);
      expect(cal.day('2026-12-25').getAttribute('aria-current')).toBe('date');
      expect(cal.marked('data-vc-date-selected')).toEqual([]);
    });

    it('outputs the markup Bootstrap styles, for one month', async () => {
      await render(SingleHost);
      const root = document.querySelector('[data-vc="calendar"]')!;
      const path = (selector: string) => root.querySelector(selector);
      expect(root.querySelector('[data-vc="controls"], [data-vc="grid"]')).toBeNull();
      expect(path('[data-vc=header] > [data-vc-arrow=prev]')).toBeTruthy();
      expect(path('[data-vc=header] > [data-vc-header=content][aria-live] > button')).toBeTruthy();
      expect(path('[data-vc=header] > [data-vc-arrow=next]')).toBeTruthy();
      expect(path('[data-vc=wrapper] > [data-vc=content][role=grid]')).toBeTruthy();
      expect(path('[data-vc=week][role=row] > [data-vc-week-day][role=columnheader]')).toBeTruthy();
      expect(
        path(
          '[data-vc=dates][role=rowgroup] > [data-vc-dates=row][role=row] > ' +
            '[data-vc-date][role=gridcell] > button[data-vc-date-btn]',
        ),
      ).toBeTruthy();
      expect(getComputedStyle(path('[data-vc-dates=row]')!).display).toBe('grid');
    });

    it('outputs the markup Bootstrap styles, for two months', async () => {
      const fixture = await render(SingleHost);
      fixture.componentInstance.displayMonths.set(2);
      await fixture.whenStable();
      const columns = document.querySelectorAll('[data-vc=grid] > [data-vc=column][role=group]');
      expect(columns.length).toBe(2);
      expect(document.querySelectorAll('[data-vc=controls] > [data-vc-arrow]').length).toBe(2);
      expect(columns[0].querySelector('[data-vc-arrow]')).toBeNull();
      expect(cal.headings()).toEqual(['December 2026', 'January 2027']);
      const middle = (element: Element) => {
        const { top, height } = element.getBoundingClientRect();
        return top + height / 2;
      };
      expect(Math.abs(middle(cal.arrow('next')) - middle(cal.button('month')))).toBeLessThan(3);
    });

    it('names each day in full', async () => {
      const fixture = await render(SingleHost);
      expect(cal.day('2026-12-25').ariaLabel).toBe('Friday 25 December 2026');
      fixture.componentInstance.calendar.set(BsCalendarJalali);
      fixture.componentInstance.locale.set('fa');
      await fixture.whenStable();
      expect(cal.day('2026-12-25').ariaLabel).toBe('جمعه ۴ دی ۱۴۰۵');
      expect(cal.day('2026-12-25').textContent!.trim()).toBe('۴');
    });

    it('names Hijri days with the offset applied', async () => {
      const fixture = await render(SingleHost);
      fixture.componentInstance.calendar.set(new BsCalendarHijri(1));
      await fixture.whenStable();
      expect(cal.day('2026-12-25').ariaLabel).toBe('Friday 16 Rajab 1448');
    });

    it('starts the week on the day of the calendar, or the one given', async () => {
      const first = () => document.querySelector('[data-vc-week-day]')!.ariaLabel;
      const fixture = await render(SingleHost);
      expect(first()).toBe('Monday');
      fixture.componentInstance.calendar.set(BsCalendarJalali);
      await fixture.whenStable();
      expect(first()).toBe('Saturday');
      fixture.componentInstance.firstDayOfWeek.set(7);
      await fixture.whenStable();
      expect(first()).toBe('Sunday');
    });

    it('hides outside days when asked', async () => {
      const fixture = await render(SingleHost);
      expect(cal.outsideDay('2027-01-01')).toBeTruthy();
      fixture.componentInstance.outsideDays.set('hidden');
      await fixture.whenStable();
      expect(cal.outsideDay('2027-01-01')).toBeNull();
    });

    it('shows the month of the selected date first', async () => {
      const fixture = TestBed.createComponent(SingleHost);
      fixture.componentInstance.value.set('2024-02-29');
      await fixture.whenStable();
      expect(cal.heading()).toBe('February 2024');
      expect(cal.marked('data-vc-date-selected')).toEqual(['2024-02-29']);
    });

    it.each([
      ['2027-03-10', null, 'March 2027'],
      [null, '2025-03-10', 'March 2025'],
    ])('limits today to %s – %s when nothing is selected', async (min, max, heading) => {
      const fixture = TestBed.createComponent(SingleHost);
      fixture.componentInstance.min.set(min);
      fixture.componentInstance.max.set(max);
      await fixture.whenStable();
      expect(cal.heading()).toBe(heading);
    });

    it('follows a value set from outside', async () => {
      const fixture = await render(SingleHost);
      fixture.componentInstance.value.set('2020-06-15');
      await fixture.whenStable();
      expect(cal.heading()).toBe('June 2020');
    });

    it('treats an unreadable value as empty', async () => {
      const fixture = TestBed.createComponent(SingleHost);
      fixture.componentInstance.value.set('not a date');
      await fixture.whenStable();
      expect(cal.heading()).toBe('December 2026');
      expect(cal.marked('data-vc-date-selected')).toEqual([]);
    });

    it('keeps the value and emits nothing when the calendar changes', async () => {
      const fixture = TestBed.createComponent(SingleHost);
      const host = fixture.componentInstance;
      host.value.set('2026-12-25');
      await fixture.whenStable();
      for (const [calendar, heading] of [
        [BsCalendarJalali, 'Dey 1405'],
        [BsCalendarHebrew, 'Tevet 5787'],
        [BsCalendarHijri, 'Rajab 1448'],
        [BsCalendarGregorian, 'December 2026'],
      ] as const) {
        host.calendar.set(calendar);
        await fixture.whenStable();
        expect(cal.heading()).toBe(heading);
        expect(cal.marked('data-vc-date-selected')).toEqual(['2026-12-25']);
      }
      expect(host.value()).toBe('2026-12-25');
      expect(host.emitted).not.toHaveBeenCalled();
    });
  });

  describe('moving between months', () => {
    it('uses the arrows', async () => {
      const fixture = await render(SingleHost);
      cal.arrow('next').click();
      await fixture.whenStable();
      expect(cal.heading()).toBe('January 2027');
      cal.arrow('prev').click();
      cal.arrow('prev').click();
      await fixture.whenStable();
      expect(cal.heading()).toBe('November 2026');
    });

    it('hides an arrow that would leave the limits', async () => {
      const fixture = TestBed.createComponent(SingleHost);
      fixture.componentInstance.min.set('2026-12-10');
      fixture.componentInstance.max.set('2027-01-10');
      await fixture.whenStable();
      expect(getComputedStyle(cal.arrow('prev')).visibility).toBe('hidden');
      expect(getComputedStyle(cal.arrow('next')).visibility).toBe('visible');
    });

    it('opens the month grid from the heading and returns to days', async () => {
      const fixture = await render(SingleHost);
      fixture.componentInstance.calendar.set(BsCalendarHebrew);
      await fixture.whenStable();
      cal.button('month').click();
      await fixture.whenStable();
      expect(cal.months().length).toBe(13);
      expect(document.querySelector('[data-vc-date]')).toBeNull();
      expect(cal.months()[3].hasAttribute('data-vc-months-month-selected')).toBe(true);
      cal.months()[6].click();
      await fixture.whenStable();
      expect(cal.heading()).toBe('Adar II 5787');
      expect(cal.months().length).toBe(0);
    });

    it('opens the year grid from the heading and returns to days', async () => {
      const fixture = await render(SingleHost);
      cal.button('year').click();
      await fixture.whenStable();
      const years = () => cal.years().map((button) => Number(button.textContent));
      expect(years().length).toBe(15);
      expect(years()).toContain(2026);
      const first = years()[0];
      cal.arrow('next').click();
      await fixture.whenStable();
      expect(years()[0]).toBe(first + 15);
      cal.years()[0].click();
      await fixture.whenStable();
      expect(cal.heading()).toBe(`December ${first + 15}`);
    });

    it('disables months and years entirely outside the limits', async () => {
      const fixture = TestBed.createComponent(SingleHost);
      fixture.componentInstance.min.set('2026-03-31');
      fixture.componentInstance.max.set('2027-01-01');
      await fixture.whenStable();
      cal.button('month').click();
      await fixture.whenStable();
      expect(cal.months().map((month) => month.disabled)).toEqual([
        ...[true, true, false, false, false, false, false, false, false, false, false, false],
      ]);
      cal.button('year').click();
      await fixture.whenStable();
      const enabled = cal.years().filter((year) => !year.disabled);
      expect(enabled.map((year) => year.textContent!.trim())).toEqual(['2026', '2027']);
    });

    it('shows a chosen month in the column it was chosen from', async () => {
      const fixture = await render(SingleHost);
      fixture.componentInstance.displayMonths.set(2);
      await fixture.whenStable();
      cal.button('month', 1).click();
      await fixture.whenStable();
      expect(cal.cell('2026-12-01')).toBeTruthy();
      cal.months()[5].click();
      await fixture.whenStable();
      expect(cal.headings()).toEqual(['May 2027', 'June 2027']);
    });

    it.each(['month', 'year'] as const)(
      'returns to the days from the %s list when the calendar changes',
      async (list) => {
        @Component({
          imports: [BsDatepicker],
          template: `<bs-datepicker locale="en" [calendar]="calendar()" />`,
        })
        class Switching {
          readonly calendar = signal<BsCalendarInput>(BsCalendarHebrew);
        }
        const fixture = await render(Switching);
        cal.button(list).click();
        await fixture.whenStable();
        expect(cal.months().length + cal.years().length).toBeGreaterThan(0);
        fixture.componentInstance.calendar.set(BsCalendarJalali);
        await fixture.whenStable();
        expect(cal.months().length + cal.years().length).toBe(0);
        expect(cal.day('2026-12-25')).toBeTruthy();
      },
    );

    it('keeps the selected day in view when the calendar changes', async () => {
      const fixture = await render(SingleHost);
      const { value, calendar, displayMonths } = fixture.componentInstance;
      value.set('2026-12-25');
      await fixture.whenStable();
      cal.arrow('next').click();
      await fixture.whenStable();
      cal.arrow('prev').click();
      await fixture.whenStable();
      calendar.set(BsCalendarJalali);
      await fixture.whenStable();
      expect(cal.marked('data-vc-date-selected')).toEqual(['2026-12-25']);

      // A month the user moved away from stays away.
      cal.arrow('next').click();
      await fixture.whenStable();
      const [year] = cal.heading().split(' ').reverse();
      calendar.set(BsCalendarGregorian);
      await fixture.whenStable();
      expect(year).toBe('1405');
      expect(cal.heading()).toBe('January 2027');

      displayMonths.set(2);
      value.set('2027-01-25');
      await fixture.whenStable();
      cal.arrow('prev').click();
      await fixture.whenStable();
      expect(cal.heading()).toBe('December 2026');
      calendar.set(BsCalendarJalali);
      await fixture.whenStable();
      expect(cal.marked('data-vc-date-selected')).toEqual(['2027-01-25']);
    });

    it('moves inside limits that arrive late, but not away from the selected day', async () => {
      const fixture = await render(SingleHost);
      const { value, min, max } = fixture.componentInstance;
      min.set('2027-03-10');
      await fixture.whenStable();
      expect(cal.heading()).toBe('March 2027');
      min.set(null);
      max.set('2026-05-10');
      await fixture.whenStable();
      expect(cal.heading()).toBe('May 2026');
      value.set('2026-02-01');
      await fixture.whenStable();
      min.set('2026-04-01');
      await fixture.whenStable();
      expect(cal.heading()).toBe('February 2026');
    });

    it('returns to the days when the month whose list is open disappears', async () => {
      const fixture = await render(SingleHost);
      const { displayMonths } = fixture.componentInstance;
      displayMonths.set(2);
      await fixture.whenStable();
      cal.button('month', 1).click();
      await fixture.whenStable();
      expect(cal.months().length).toBe(12);
      displayMonths.set(1);
      await fixture.whenStable();
      await fixture.whenStable();
      expect(cal.months().length).toBe(0);
      expect(cal.arrow('next').style.visibility).toBe('');
      expect(document.activeElement).toBe(cal.day('2026-12-25'));
    });

    it('navigateTo() shows a month', async () => {
      const fixture = await render(SingleHost);
      document.querySelector<HTMLElement>('#go')!.click();
      await fixture.whenStable();
      expect(cal.heading()).toBe('May 2030');
    });
  });

  describe('single', () => {
    it('writes an ISO value when a day is chosen, and null when it is chosen again', async () => {
      const fixture = await render(SingleHost);
      const { emitted } = fixture.componentInstance;
      cal.day('2026-12-10').click();
      await fixture.whenStable();
      expect(emitted).toHaveBeenLastCalledWith('2026-12-10');
      expect(cal.marked('data-vc-date-selected')).toEqual(['2026-12-10']);
      expect(cal.cell('2026-12-10').ariaSelected).toBe('true');
      cal.day('2026-12-10').click();
      await fixture.whenStable();
      expect(emitted).toHaveBeenLastCalledWith(null);
      expect(emitted).toHaveBeenCalledTimes(2);
    });

    it('writes ISO values while another calendar is shown', async () => {
      const fixture = await render(SingleHost);
      fixture.componentInstance.calendar.set(BsCalendarJalali);
      await fixture.whenStable();
      cal.day('2027-01-01').click();
      expect(fixture.componentInstance.value()).toBe('2027-01-01');
    });

    it('does not choose disabled days or days beyond the limits', async () => {
      const fixture = TestBed.createComponent(SingleHost);
      const host = fixture.componentInstance;
      host.min.set('2026-12-10');
      host.max.set('2026-12-20');
      host.markDisabled.set((_, { value }) => value === '2026-12-15');
      await fixture.whenStable();
      for (const iso of ['2026-12-09', '2026-12-15', '2026-12-21']) {
        expect(cal.day(iso).ariaDisabled).toBe('true');
        expect(cal.cell(iso).hasAttribute('data-vc-date-disabled')).toBe(true);
        cal.day(iso).click();
      }
      expect(host.emitted).not.toHaveBeenCalled();
      cal.day('2026-12-10').click();
      expect(host.value()).toBe('2026-12-10');
    });

    it('chooses nothing when disabled', async () => {
      const fixture = await render(SingleHost);
      fixture.componentInstance.disabled.set(true);
      await fixture.whenStable();
      cal.day('2026-12-10').click();
      expect(fixture.componentInstance.emitted).not.toHaveBeenCalled();
      expect(cal.day('2026-12-10').ariaDisabled).toBe('true');
    });

    it('passes the displayed date, the model value and the calendar to markDisabled', async () => {
      const fixture = await render(SingleHost);
      const markDisabled = vi.fn(() => false);
      fixture.componentInstance.markDisabled.set(markDisabled);
      fixture.componentInstance.calendar.set(BsCalendarJalali);
      await fixture.whenStable();
      expect(markDisabled).toHaveBeenCalledWith(
        { year: 1405, month: 10, day: 4 },
        { value: '2026-12-25', calendar: expect.any(BsCalendarJalali) },
      );
    });

    it('moves to the neighbouring month when an outside day is chosen', async () => {
      const fixture = await render(SingleHost);
      cal.outsideDay('2027-01-02').click();
      await fixture.whenStable();
      expect(cal.heading()).toBe('January 2027');
      expect(fixture.componentInstance.value()).toBe('2027-01-02');
    });

    it('stays put when a day of the second month is chosen', async () => {
      const fixture = await render(SingleHost);
      fixture.componentInstance.displayMonths.set(2);
      await fixture.whenStable();
      cal.day('2027-01-20').click();
      await fixture.whenStable();
      expect(cal.headings()).toEqual(['December 2026', 'January 2027']);
    });

    it('clear() empties the value', async () => {
      const fixture = TestBed.createComponent(SingleHost);
      fixture.componentInstance.value.set('2026-12-10');
      await fixture.whenStable();
      document.querySelector<HTMLElement>('#clear')!.click();
      await fixture.whenStable();
      expect(fixture.componentInstance.value()).toBeNull();
      expect(cal.marked('data-vc-date-selected')).toEqual([]);
    });
  });

  describe('range', () => {
    it('selects a range and emits only when it is complete', async () => {
      const fixture = await render(RangeHost);
      const { emitted } = fixture.componentInstance;
      cal.day('2026-12-08').click();
      await fixture.whenStable();
      expect(emitted).not.toHaveBeenCalled();
      expect(cal.status()).toBe('Choose an end date.');
      cal.day('2026-12-10').click();
      await fixture.whenStable();
      expect(emitted.mock.calls).toEqual([[{ start: '2026-12-08', end: '2026-12-10' }]]);
      expect(cal.status()).toBe('');
      expect(cal.marked('data-vc-date-selected')).toEqual([
        '2026-12-08 first',
        '2026-12-09 middle',
        '2026-12-10 last',
      ]);
    });

    it('swaps reversed ends and accepts one day', async () => {
      const fixture = await render(RangeHost);
      cal.day('2026-12-10').click();
      cal.day('2026-12-08').click();
      expect(fixture.componentInstance.value()).toEqual({ start: '2026-12-08', end: '2026-12-10' });
      cal.day('2026-12-20').click();
      cal.day('2026-12-20').click();
      expect(fixture.componentInstance.value()).toEqual({ start: '2026-12-20', end: '2026-12-20' });
    });

    it('previews the range under the pointer', async () => {
      const fixture = await render(RangeHost);
      cal.day('2026-12-08').click();
      await userEvent.hover(cal.day('2026-12-10'));
      await fixture.whenStable();
      expect(cal.marked('data-vc-date-hover')).toEqual([
        '2026-12-08 first',
        '2026-12-09',
        '2026-12-10 last',
      ]);
    });

    it('starts a new range after a complete one, and Escape restores the old one', async () => {
      const fixture = await render(RangeHost);
      fixture.componentInstance.value.set({ start: '2026-12-01', end: '2026-12-02' });
      await fixture.whenStable();
      cal.day('2026-12-20').focus();
      cal.day('2026-12-20').click();
      await fixture.whenStable();
      expect(cal.marked('data-vc-date-selected')).toEqual(['2026-12-20 first-and-last']);
      await userEvent.keyboard('{Escape}');
      await fixture.whenStable();
      expect(cal.marked('data-vc-date-selected')).toEqual(['2026-12-01 first', '2026-12-02 last']);
      expect(fixture.componentInstance.emitted).not.toHaveBeenCalled();
    });

    it('may span a disabled day but not end on one', async () => {
      const fixture = await render(RangeHost);
      cal.day('2026-12-10').click();
      cal.day('2026-12-12').click();
      expect(fixture.componentInstance.value()).toBeNull();
      cal.day('2026-12-14').click();
      expect(fixture.componentInstance.value()).toEqual({ start: '2026-12-10', end: '2026-12-14' });
    });
  });

  it('multiple: toggles days and keeps them in date order', async () => {
    const fixture = await render(MultipleHost);
    const { value } = fixture.componentInstance;
    cal.day('2026-12-20').click();
    cal.day('2026-12-05').click();
    cal.day('2026-12-11').click();
    expect(value()).toEqual(['2026-12-05', '2026-12-11', '2026-12-20']);
    cal.day('2026-12-11').click();
    expect(value()).toEqual(['2026-12-05', '2026-12-20']);
  });

  describe('configuration', () => {
    @Component({
      imports: [BsDatepicker],
      template: `<bs-datepicker [locale]="locale()" />`,
      providers: [provideBsScopedConfig({ datepicker: { numerals: 'arabext' } })],
    })
    class ConfiguredHost {
      readonly locale = signal<string | undefined>(undefined);
    }

    it('takes the input, then the nearest config, then the default', async () => {
      TestBed.configureTestingModule({
        providers: [
          provideBsConfig({
            datepicker: {
              calendar: BsCalendarJalali,
              locale: 'fa',
              labels: { nextMonth: 'ماه بعد' },
            },
          }),
        ],
      });
      const fixture = await render(ConfiguredHost);
      expect(cal.heading()).toBe('دی ۱۴۰۵');
      expect(cal.arrow('next').ariaLabel).toBe('ماه بعد');
      expect(cal.arrow('prev').ariaLabel).toBe('Previous month');
      fixture.componentInstance.locale.set('en');
      await fixture.whenStable();
      expect(cal.heading()).toBe('Dey ۱۴۰۵');
    });
  });

  it('logs one error in development when the value does not fit the mode', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const range = TestBed.createComponent(RangeHost);
    range.componentInstance.value.set('2026-12-01' as unknown as BsDateRange<string>);
    await range.whenStable();
    expect(error).toHaveBeenCalledTimes(1);
    expect(String(error.mock.calls[0][0])).toContain('range');
    error.mockClear();
    const empty = TestBed.createComponent(MultipleHost);
    empty.componentInstance.value.set(null as unknown as string[]);
    await empty.whenStable();
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });

  it('stays below a sticky header', async () => {
    @Component({
      imports: [BsDatepicker],
      template: `
        <header style="position: sticky; inset-block-start: 0; z-index: 1; height: 100px"></header>
        <div style="margin-block-start: -100px"><bs-datepicker [displayMonths]="2" /></div>
      `,
    })
    class HeaderHost {}
    await render(HeaderHost);
    const arrow = document.querySelector('[data-vc-arrow="next"]')!;
    for (const button of [cal.button('month'), arrow]) {
      const { x, y, width, height } = button.getBoundingClientRect();
      const top = document.elementFromPoint(x + width / 2, y + height / 2)!;
      expect(top.tagName).toBe('HEADER');
    }
  });
});
