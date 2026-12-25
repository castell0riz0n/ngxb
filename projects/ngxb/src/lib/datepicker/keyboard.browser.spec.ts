import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { userEvent } from 'vitest/browser';
import { cal, freezeToday, render } from '../../../testing/datepicker';
import { BsCalendarInput } from './calendars/calendar';
import { BsCalendarGregorian } from './calendars/gregorian';
import { BsCalendarJalali } from './calendars/jalali';
import { BsDatepicker } from './datepicker';
import type { BsDayInfo } from './datepicker-base';
import type { BsDatepickerMode } from './selection';

@Component({
  imports: [BsDatepicker],
  template: `
    <div [dir]="dir()">
      <div>
        <bs-datepicker
          locale="en"
          [mode]="mode()"
          [(value)]="value"
          [calendar]="calendar()"
          [minDate]="min()"
          [maxDate]="max()"
          [markDisabled]="markDisabled()"
          [displayMonths]="displayMonths()"
        />
      </div>
    </div>
  `,
})
class Host {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly mode = signal<BsDatepickerMode>('single');
  readonly value = signal<unknown>(null);
  readonly calendar = signal<BsCalendarInput>(BsCalendarGregorian);
  readonly min = signal<unknown>(null);
  readonly max = signal<unknown>(null);
  readonly markDisabled = signal<((date: unknown, info: BsDayInfo<unknown>) => boolean) | null>(
    null,
  );
  readonly displayMonths = signal(1);
}

describe('datepicker keyboard', () => {
  freezeToday();
  let fixture: ComponentFixture<Host>;
  let host: Host;

  const start = async (setup: (host: Host) => void = () => {}) => {
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    setup(host);
    await fixture.whenStable();
  };
  const press = async (...keys: string[]) => {
    for (const key of keys) {
      await userEvent.keyboard(key);
      await fixture.whenStable();
    }
  };
  const focus = async (iso: string) => {
    cal.day(iso).focus();
    await fixture.whenStable();
  };
  /** The ISO date of the focused day. */
  const focused = () =>
    document.activeElement?.closest('[data-vc-date]')?.getAttribute('data-vc-date');
  const stops = () =>
    [...document.querySelectorAll('[data-vc-date-btn][tabindex="0"]')].map((button) =>
      button.closest('[data-vc-date]')!.getAttribute('data-vc-date'),
    );

  it('moves straight from day to day and from month to month', async () => {
    await start();
    await focus('2026-12-10');
    const visited: string[] = [];
    const listener = ({ target }: Event) => visited.push((target as HTMLElement).tagName);
    document.addEventListener('focusin', listener);
    // Two keys at once: the second must not wait for the first to be drawn.
    await userEvent.keyboard('{ArrowRight}{ArrowDown}');
    expect(focused()).toBe('2026-12-18');
    await fixture.whenStable();
    expect(stops()).toEqual(['2026-12-18']);
    // Stopping at the calendar itself would make a screen reader announce it at every key.
    expect(visited).toEqual(['BUTTON', 'BUTTON']);
    cal.button('month').click();
    await fixture.whenStable();
    visited.length = 0;
    await press('{ArrowUp}');
    document.removeEventListener('focusin', listener);
    expect(visited).toEqual(['BUTTON']);
    expect(document.activeElement).toBe(cal.months()[7]);
  });

  describe('the single tab stop', () => {
    it('is today, then the selected day, then the focused day', async () => {
      await start();
      expect(stops()).toEqual(['2026-12-25']);
      host.value.set('2026-12-10');
      await fixture.whenStable();
      expect(stops()).toEqual(['2026-12-10']);
      await focus('2026-12-11');
      expect(stops()).toEqual(['2026-12-11']);
    });

    it('is the first available day when there is nothing else', async () => {
      await start((h) => h.min.set('2027-02-10'));
      expect(stops()).toEqual(['2027-02-10']);
    });
  });

  it.each([
    ['ltr', '2026-12-16', '2026-12-14'],
    ['rtl', '2026-12-14', '2026-12-16'],
  ] as const)('moves by day and week in %s', async (dir, right, left) => {
    await start((h) => h.dir.set(dir));
    await focus('2026-12-15');
    await press('{ArrowRight}');
    expect(focused()).toBe(right);
    await press('{ArrowLeft}', '{ArrowLeft}');
    expect(focused()).toBe(left);
    await focus('2026-12-15');
    await press('{ArrowDown}');
    expect(focused()).toBe('2026-12-22');
    await press('{ArrowUp}', '{ArrowUp}');
    expect(focused()).toBe('2026-12-08');
  });

  it('follows the direction of an ancestor changed while running', async () => {
    await start();
    await focus('2026-12-15');
    host.dir.set('rtl');
    await fixture.whenStable();
    await press('{ArrowRight}');
    expect(focused()).toBe('2026-12-14');
  });

  it('moves with Home, End, Page Up and Page Down', async () => {
    await start();
    await focus('2026-12-16');
    await press('{Home}');
    expect(focused()).toBe('2026-12-14');
    await press('{End}');
    expect(focused()).toBe('2026-12-20');
    await press('{PageDown}');
    expect(focused()).toBe('2027-01-20');
    expect(cal.heading()).toBe('January 2027');
    await press('{PageUp}', '{Shift>}{PageUp}{/Shift}');
    expect(focused()).toBe('2025-12-20');
    await press('{Shift>}{PageDown}{/Shift}');
    expect(focused()).toBe('2026-12-20');
  });

  it('moves in the months of the calendar on screen', async () => {
    await start((h) => h.calendar.set(BsCalendarJalali));
    await focus('2026-12-25');
    await press('{PageDown}');
    expect(focused()).toBe('2027-01-24');
    expect(cal.heading()).toBe('Bahman 1405');
  });

  it('shows the next month when focus leaves the visible ones', async () => {
    await start((h) => h.displayMonths.set(2));
    await focus('2026-12-31');
    await press('{ArrowRight}');
    expect(focused()).toBe('2027-01-01');
    expect(cal.headings()).toEqual(['December 2026', 'January 2027']);
    await focus('2027-01-31');
    await press('{ArrowRight}');
    expect(focused()).toBe('2027-02-01');
    expect(cal.headings()).toEqual(['January 2027', 'February 2027']);
    await focus('2027-01-01');
    await press('{ArrowLeft}');
    expect(focused()).toBe('2026-12-31');
    expect(cal.headings()).toEqual(['December 2026', 'January 2027']);
  });

  it('lands on disabled days but does not choose them', async () => {
    await start((h) => h.markDisabled.set((_, { value }) => value === '2026-12-16'));
    await focus('2026-12-15');
    await press('{ArrowRight}');
    expect(focused()).toBe('2026-12-16');
    expect(document.activeElement!.ariaDisabled).toBe('true');
    await press('{Enter}', ' ');
    expect(host.value()).toBeNull();
  });

  it('stops at the limits', async () => {
    await start((h) => {
      h.min.set('2026-12-10');
      h.max.set('2026-12-20');
    });
    await focus('2026-12-19');
    await press('{ArrowRight}', '{ArrowRight}');
    expect(focused()).toBe('2026-12-20');
    await press('{PageUp}', '{ArrowLeft}');
    expect(focused()).toBe('2026-12-10');
    expect(cal.heading()).toBe('December 2026');
  });

  it.each([
    ['Enter', '{Enter}'],
    ['Space', ' '],
  ])('chooses with %s', async (_, key) => {
    await start();
    await focus('2026-12-15');
    await press(key);
    expect(host.value()).toBe('2026-12-15');
    expect(focused()).toBe('2026-12-15');
  });

  it('keeps focus on an outside day after choosing it', async () => {
    await start();
    cal.outsideDay('2027-01-02').focus();
    await press('{Enter}');
    expect(cal.heading()).toBe('January 2027');
    expect(focused()).toBe('2027-01-02');
  });

  it('moves on from an outside day', async () => {
    await start();
    cal.outsideDay('2027-01-02').focus();
    await press('{ArrowRight}');
    expect(focused()).toBe('2027-01-03');
    expect(cal.heading()).toBe('January 2027');
  });

  it('previews a range as focus moves', async () => {
    await start((h) => h.mode.set('range'));
    await focus('2026-12-15');
    await press('{Enter}', '{ArrowRight}', '{ArrowRight}');
    expect(cal.marked('data-vc-date-hover')).toEqual([
      '2026-12-15 first',
      '2026-12-16',
      '2026-12-17 last',
    ]);
  });

  it('leaves shortcuts of the browser alone', async () => {
    await start();
    await focus('2026-12-15');
    const event = new KeyboardEvent('keydown', {
      key: 'ArrowLeft',
      altKey: true,
      bubbles: true,
      cancelable: true,
    });
    document.activeElement!.dispatchEvent(event);
    await fixture.whenStable();
    expect(event.defaultPrevented).toBe(false);
    expect(focused()).toBe('2026-12-15');
  });

  it('moves through the month grid and returns focus to the days', async () => {
    await start((h) => h.max.set('2026-12-31'));
    cal.button('month').click();
    await fixture.whenStable();
    expect(document.activeElement!.ariaLabel).toBe('December');
    expect(document.querySelectorAll('[data-vc-months-month][tabindex="0"]').length).toBe(1);
    await press('{ArrowUp}');
    expect(document.activeElement!.ariaLabel).toBe('August');
    await press('{ArrowLeft}');
    expect(document.activeElement!.ariaLabel).toBe('July');
    await press('{Home}');
    expect(document.activeElement!.ariaLabel).toBe('May');
    await press('{End}', '{Enter}');
    expect(cal.heading()).toBe('August 2026');
    expect(focused()).toBe('2026-08-25');
  });

  it('skips disabled choices and swaps Left and Right in RTL', async () => {
    await start((h) => {
      h.dir.set('rtl');
      h.min.set('2026-03-05');
      h.value.set('2026-05-05');
    });
    cal.button('month').click();
    await fixture.whenStable();
    await press('{ArrowLeft}');
    expect(document.activeElement!.ariaLabel).toBe('June');
    await press('{ArrowRight}', '{ArrowRight}', '{ArrowRight}', '{ArrowRight}');
    expect(document.activeElement!.ariaLabel).toBe('March');
  });

  it('moves through the year grid by page', async () => {
    await start();
    cal.button('year').click();
    await fixture.whenStable();
    expect(document.activeElement!.textContent!.trim()).toBe('2026');
    await press('{ArrowDown}');
    expect(document.activeElement!.textContent!.trim()).toBe('2031');
    await press('{PageDown}');
    expect(document.activeElement!.textContent!.trim()).toBe('2046');
    await press('{Enter}');
    expect(cal.heading()).toBe('December 2046');
    expect(focused()).toBe('2046-12-25');
  });

  it('moves focus into the days when an arrow disappears under it', async () => {
    await start((h) => h.max.set('2027-01-10'));
    cal.arrow('next').focus();
    await press('{Enter}');
    expect(cal.heading()).toBe('January 2027');
    expect(focused()).toBe('2027-01-01');
  });

  it.each<[string, (host: Host) => void]>([
    ['every day is disabled', (h) => h.markDisabled.set(() => true)],
    [
      'minDate is after maxDate',
      (h) => {
        h.min.set('2027-01-10');
        h.max.set('2026-12-01');
      },
    ],
  ])('stays usable when %s', async (_, setup) => {
    await start(setup);
    expect(stops().length).toBe(1);
    document.querySelector<HTMLElement>('[data-vc-date-btn][tabindex="0"]')!.focus();
    await press('{ArrowRight}', '{ArrowUp}', '{PageDown}', '{Home}', '{Shift>}{PageUp}{/Shift}');
    expect(focused()).toBeTruthy();
    await press('{Enter}');
    expect(host.value()).toBeNull();
  });
});
