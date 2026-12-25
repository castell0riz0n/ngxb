import { Component, signal } from '@angular/core';
import axe from 'axe-core';
import { cal, freezeToday, render } from '../../../testing/datepicker';
import type { BsCalendarInput } from './calendars/calendar';
import { BsCalendarGregorian } from './calendars/gregorian';
import { BsCalendarJalali } from './calendars/jalali';
import { BsDatepicker } from './datepicker';
import type { BsDateRange, BsDayInfo } from './datepicker-base';
import { BsInputDatepicker } from './input-datepicker';

/** Bootstrap's own white on its primary blue is 3.56:1, for buttons and selected days alike. */
const isBootstrapPrimary = (data?: { fgColor?: string; bgColor?: string }) =>
  data?.fgColor === '#ffffff' && data.bgColor === '#0087fe';

describe.each(['light', 'dark'])('accessibility in %s', (theme) => {
  freezeToday();
  beforeEach(() => document.documentElement.setAttribute('data-bs-theme', theme));
  afterEach(() => document.documentElement.removeAttribute('data-bs-theme'));

  const check = async (disabledRules: string[] = []) => {
    // Colours are only final once nothing is fading any more.
    await Promise.allSettled(document.getAnimations().map((animation) => animation.finished));
    // The first two are about a whole page, which this is not.
    const off = ['region', 'page-has-heading-one', ...disabledRules];
    const { violations, passes } = await axe.run(document.body, {
      rules: Object.fromEntries(off.map((rule) => [rule, { enabled: false }])),
    });
    expect(passes.length).toBeGreaterThan(5);
    const found = violations.flatMap(({ id, nodes }) =>
      nodes
        .filter((node) => !node.any.some(({ data }) => isBootstrapPrimary(data)))
        .map((node) => `${id}: ${node.html} ${node.failureSummary}`),
    );
    expect(found).toEqual([]);
  };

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
    await check();
    fixture.componentInstance.months.set(2);
    await fixture.whenStable();
    await check();
    for (const part of ['month', 'year'] as const) {
      cal.button(part).click();
      await fixture.whenStable();
      await check();
    }
  });

  it('with a second calendar', async () => {
    const fixture = await render(InlineHost);
    fixture.componentInstance.secondary.set(BsCalendarGregorian);
    await fixture.whenStable();
    expect(document.querySelector('small')).toBeTruthy();
    // The rule wants "4 25" in the name, which holds both dates in full instead.
    await check(['label-content-name-mismatch']);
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
    await check();
    fixture.nativeElement.querySelector('button').click();
    await fixture.whenStable();
    expect(cal.heading()).toBe('December 2026');
    await check();
  });
});
