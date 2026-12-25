import { Component, signal } from '@angular/core';
import { expectAccessible } from '../../../testing/a11y';
import { cal, freezeToday, render } from '../../../testing/datepicker';
import type { BsCalendarInput } from './calendars/calendar';
import { BsCalendarGregorian } from './calendars/gregorian';
import { BsCalendarJalali } from './calendars/jalali';
import { BsDatepicker } from './datepicker';
import type { BsDateRange, BsDayInfo } from './datepicker-base';
import { BsInputDatepicker } from './input-datepicker';

describe.each(['light', 'dark'])('accessibility in %s', (theme) => {
  freezeToday();
  beforeEach(() => document.documentElement.setAttribute('data-bs-theme', theme));
  afterEach(() => document.documentElement.removeAttribute('data-bs-theme'));

  @Component({
    imports: [BsDatepicker],
    template: `
      <bs-datepicker
        mode="range"
        locale="en"
        [value]="range"
        [displayMonths]="months()"
        [markDisabled]="off"
        [calendar]="jalali"
        [secondaryCalendar]="secondary()"
      />
    `,
  })
  class InlineHost {
    readonly jalali = BsCalendarJalali;
    readonly secondary = signal<BsCalendarInput | undefined>(undefined);
    readonly range: BsDateRange<string> = { start: '2026-12-26', end: '2026-12-29' };
    readonly months = signal(1);
    readonly off = (_: unknown, { value }: BsDayInfo<string>) => value === '2026-12-24';
  }

  it('inline, with two months and with the month and year grids', async () => {
    const fixture = await render(InlineHost);
    await expectAccessible();
    fixture.componentInstance.months.set(2);
    await fixture.whenStable();
    await expectAccessible();
    for (const part of ['month', 'year'] as const) {
      cal.button(part).click();
      await fixture.whenStable();
      await expectAccessible();
    }
  });

  it('with a second calendar', async () => {
    const fixture = await render(InlineHost);
    fixture.componentInstance.secondary.set(BsCalendarGregorian);
    await fixture.whenStable();
    expect(document.querySelector('small')).toBeTruthy();
    // The rule wants "4 25" in the name, which holds both dates in full instead.
    await expectAccessible(['label-content-name-mismatch']);
  });

  it('with the popup open', async () => {
    @Component({
      imports: [BsInputDatepicker],
      template: `
        <label for="date">Departure</label>
        <input
          class="form-control"
          id="date"
          bsDatepicker
          #picker="bsDatepicker"
          [toggleElement]="toggle"
        />
        <button #toggle type="button" class="btn-solid theme-primary">Choose a date</button>
      `,
    })
    class PopupHost {}
    const fixture = await render(PopupHost);
    await expectAccessible();
    fixture.nativeElement.querySelector('button').click();
    await fixture.whenStable();
    expect(cal.heading()).toBe('December 2026');
    await expectAccessible();
  });
});
