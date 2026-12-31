import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { provideBsConfig } from '@whiteink/ngxb';
import { page as browser, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../testing/a11y';
import { cal, freezeToday } from '../../../testing/datepicker';
import { el, Page } from '../../../testing/dom';
import type { BsCalendarInput, BsDateStruct } from './calendars/calendar';
import { BsCalendarGregorian } from './calendars/gregorian';
import { BsCalendarHebrew } from './calendars/hebrew';
import { BsCalendarHijri } from './calendars/hijri';
import { BsCalendarJalali } from './calendars/jalali';
import { BsDatepicker } from './datepicker';
import type { BsDateRange, BsDayInfo } from './datepicker-base';
import { BsInputDatepicker } from './input-datepicker';
import type { BsDatepickerPreset, BsDatepickerPresetName } from './presets';
import type { BsDatepickerMode } from './selection';

type Presets = readonly (BsDatepickerPresetName | BsDatepickerPreset<string>)[];

const NAMES = ['today', 'last7Days', 'thisMonth', 'lastMonth'] as const;

@Component({
  imports: [BsDatepicker],
  template: `
    <main [dir]="dir()">
      <h1>Report</h1>
      <bs-datepicker
        aria-label="Period"
        locale="en"
        [mode]="mode()"
        [calendar]="calendar()"
        [presets]="presets()"
        [minDate]="min()"
        [maxDate]="max()"
        [markDisabled]="markDisabled()"
        [disabled]="disabled()"
        [displayMonths]="displayMonths()"
        [(value)]="value"
        (valueChange)="changes.push($event)"
      />
    </main>
  `,
})
class Inline {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly mode = signal<BsDatepickerMode>('range');
  readonly calendar = signal<BsCalendarInput>(BsCalendarGregorian);
  readonly presets = signal<Presets | undefined>(NAMES);
  readonly min = signal<string | null>(null);
  readonly max = signal<string | null>(null);
  readonly markDisabled = signal<((date: BsDateStruct, info: BsDayInfo<string>) => boolean) | null>(
    null,
  );
  readonly disabled = signal(false);
  readonly displayMonths = signal(1);
  readonly value = signal<BsDateRange<string> | string | null>(null);
  readonly changes: unknown[] = [];
}

@Component({
  imports: [BsInputDatepicker, ReactiveFormsModule],
  template: `
    <main [dir]="dir()">
      <h1>Report</h1>
      <!-- Can have the focus, which Safari gives it when a button in it is pressed. -->
      <div tabindex="-1">
        <label for="period">Period</label>
        <input
          class="form-control"
          id="period"
          bsDatepicker
          mode="range"
          locale="en"
          [displayMonths]="2"
          [sheetOnMobile]="sheet()"
          [presets]="presets"
          [formControl]="control"
        />
      </div>
    </main>
  `,
})
class Popup {
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly sheet = signal(false);
  readonly presets = NAMES;
  readonly control = new FormControl<BsDateRange<string> | null>(null);
}

const group = () => document.querySelector<HTMLElement>('.presets');
const buttons = () => [...(group()?.querySelectorAll('button') ?? [])];
const names = () => buttons().map((one) => one.textContent!.trim());
const preset = (name: string) => buttons().find((one) => one.textContent!.trim() === name)!;
const marked = () =>
  buttons()
    .filter((one) => one.matches('[aria-pressed=true].active'))
    .map((one) => one.textContent!.trim());
const popup = () =>
  document.querySelector<HTMLElement>('[data-vc="calendar"]:not([data-vc-calendar-closing])');

describe('presets of a datepicker', () => {
  freezeToday();
  beforeEach(() => browser.viewport(1000, 700));
  afterEach(() => document.documentElement.removeAttribute('data-bs-theme'));

  it('choose a range with one click, and say which one it is', async () => {
    const page = await Page.open(Inline);
    expect(names()).toEqual(['Today', 'Last 7 days', 'This month', 'Last month']);
    expect(group()!.role).toBe('group');
    expect(group()!.ariaLabel).toBe('Ready-made ranges');
    expect(marked()).toEqual([]);
    await page.click(preset('Last month'));
    expect(page.host.value()).toEqual({ start: '2026-11-01', end: '2026-11-30' });
    expect(page.host.changes).toHaveLength(1);
    expect(cal.heading()).toBe('November 2026');
    expect(marked()).toEqual(['Last month']);

    // By hand, too.
    page.host.value.set({ start: '2026-12-19', end: '2026-12-25' });
    await page.settle();
    expect(marked()).toEqual(['Last 7 days']);
    page.host.value.set({ start: '2026-12-19', end: '2026-12-24' });
    await page.settle();
    expect(marked()).toEqual([]);
  });

  it('take the place of a range that has no end yet', async () => {
    const page = await Page.open(Inline);
    await page.click(cal.day('2026-12-08'));
    await page.click(preset('Today'));
    expect(page.host.value()).toEqual({ start: '2026-12-25', end: '2026-12-25' });
    expect(cal.status()).toBe('');
    await page.click(cal.day('2026-12-08'));
    // The one that is chosen now is no longer the one that people see.
    expect(marked()).toEqual([]);
  });

  it.each([
    ['Gregorian', BsCalendarGregorian, '2026-12-01', '2026-12-31'],
    ['Jalali', BsCalendarJalali, '2026-12-22', '2027-01-20'],
    ['Hijri', BsCalendarHijri, '2026-12-11', '2027-01-09'],
    ['Hebrew', BsCalendarHebrew, '2026-12-11', '2027-01-08'],
  ])('follow the calendar on screen: %s', async (_, calendar, start, end) => {
    const page = await Page.open(Inline, (host) => host.calendar.set(calendar));
    await page.click(preset('This month'));
    expect(page.host.value()).toEqual({ start, end });
    // The first and the last day of the month that is shown.
    const days = cal.marked('data-vc-date-selected');
    expect(days[0]).toBe(`${start} first`);
    expect(days.at(-1)).toBe(`${end} last`);
    expect(document.querySelectorAll('[data-vc-date-month="current"]')).toHaveLength(days.length);
  });

  it('are cut to the limits, and off where nothing is left', async () => {
    const page = await Page.open(Inline, (host) => {
      host.min.set('2026-12-10');
      host.max.set('2026-12-25');
    });
    expect(preset('Last month').disabled).toBe(true);
    await page.click(preset('This month'));
    expect(page.host.value()).toEqual({ start: '2026-12-10', end: '2026-12-25' });
    expect(marked()).toEqual(['This month']);
  });

  it('are off when an end cannot be chosen, or the whole picker is', async () => {
    const page = await Page.open(Inline, (host) =>
      host.markDisabled.set((_, { value }) => value === '2026-12-19' || value === '2026-12-10'),
    );
    const off = () => buttons().filter((one) => one.disabled);
    expect(off().map((one) => one.textContent!.trim())).toEqual(['Last 7 days']);
    page.host.disabled.set(true);
    await page.settle();
    expect(off()).toHaveLength(4);
  });

  it('can be your own: fixed days, or days that follow today', async () => {
    const page = await Page.open(Inline, (host) => {
      host.calendar.set(BsCalendarJalali);
      host.presets.set([
        { label: 'Winter term', range: { start: '2026-12-01', end: '2027-02-28' } },
        {
          label: 'Next month',
          range: (today, { calendar }) => {
            const start = calendar.getNext({ ...today, day: 1 }, 'm');
            const end = { ...start, day: calendar.getDaysInMonth(start.year, start.month) };
            return { start, end };
          },
        },
        { label: 'Broken', range: { start: 'soon', end: 'later' } },
        {
          label: 'Nonsense',
          range: (today) => ({ start: today, end: { year: NaN, month: 1, day: 1 } }),
        },
      ]);
    });
    await page.click(preset('Winter term'));
    expect(page.host.value()).toEqual({ start: '2026-12-01', end: '2027-02-28' });
    await page.click(preset('Next month'));
    // Bahman 1405.
    expect(page.host.value()).toEqual({ start: '2027-01-21', end: '2027-02-19' });
    expect(preset('Broken').disabled).toBe(true);
    expect(preset('Nonsense').disabled).toBe(true);
  });

  it('are only there for a range', async () => {
    const page = await Page.open(Inline, (host) => host.mode.set('single'));
    expect(group()).toBeNull();
    page.host.mode.set('range');
    page.host.presets.set([]);
    await page.settle();
    expect(group()).toBeNull();
  });

  it('come from the settings, with their texts', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideBsConfig({
          datepicker: { presets: ['today'], labels: { today: 'Heute', presets: 'Zeiträume' } },
        }),
      ],
    });
    const page = await Page.open(Inline, (host) => host.presets.set(undefined));
    expect(names()).toEqual(['Heute']);
    expect(group()!.ariaLabel).toBe('Zeiträume');
    page.host.presets.set(['yesterday']);
    await page.settle();
    expect(names()).toEqual(['Yesterday']);
  });

  it('close the popup, tell the form and give the focus back', async () => {
    const page = await Page.open(Popup);
    const { control } = page.host;
    await page.click('#period');
    // As slow as people are: the popup must not take the press for leaving it.
    await userEvent.click(preset('Last 7 days'), { delay: 150 });
    await page.settle();
    expect(control.value).toEqual({ start: '2026-12-19', end: '2026-12-25' });
    expect(control.dirty).toBe(true);
    expect(popup()).toBeNull();
    expect(document.activeElement).toBe(el('#period'));
    expect(el<HTMLInputElement>('#period').value).toBe('2026/12/19 – 2026/12/25');
  });

  it('can be reached with Tab from the field', async () => {
    const page = await Page.open(Popup);
    await page.click('#period');
    await page.press('{Tab}');
    expect(document.activeElement).toBe(preset('Today'));
    await page.press('{Enter}');
    expect(page.host.control.value).toEqual({ start: '2026-12-25', end: '2026-12-25' });
    expect(popup()).toBeNull();
  });

  describe.each(['ltr', 'rtl'] as const)('in %s', (dir) => {
    it('stand beside the days, with the arrows over the days alone', async () => {
      const page = await Page.open(Popup, (host) => host.dir.set(dir));
      await page.click('#period');
      const [side, days, prev, next] = [
        group()!,
        el('[data-vc="grid"]'),
        cal.arrow('prev'),
        cal.arrow('next'),
      ].map((one) => one.getBoundingClientRect());
      const isBefore = dir === 'ltr' ? side.right <= days.left : days.right <= side.left;
      expect(isBefore).toBe(true);
      for (const arrow of [prev, next]) {
        expect(arrow.left).toBeGreaterThanOrEqual(days.left - 1);
        expect(arrow.right).toBeLessThanOrEqual(days.right + 1);
      }
      expect(popup()!.scrollWidth).toBeLessThanOrEqual(popup()!.clientWidth);
      await expectAccessible();
    });

    it.each([576, 600, 700, 767])(
      'fit beside two months, or above them, at %s pixels',
      async (width) => {
        await browser.viewport(width, 700);
        const page = await Page.open(Popup, (host) => host.dir.set(dir));
        await page.click('#period');
        expect(cal.headings()).toHaveLength(2);
        expect(popup()!.scrollWidth).toBeLessThanOrEqual(popup()!.clientWidth);
        const inside = popup()!.getBoundingClientRect();
        const days = document.querySelectorAll('[data-vc-date-btn]');
        const beside = group()!.getBoundingClientRect();
        const first = el('[data-vc="grid"]').getBoundingClientRect();
        expect(
          dir === 'ltr' ? first.left - beside.right : beside.left - first.right,
        ).toBeGreaterThan(0);
        for (const one of [...buttons(), ...days]) {
          const { left, right } = one.getBoundingClientRect();
          expect(left).toBeGreaterThanOrEqual(inside.left);
          expect(right).toBeLessThanOrEqual(inside.right);
        }
      },
    );

    it('stand in one row above the days on a phone', async () => {
      await browser.viewport(360, 700);
      const page = await Page.open(Popup, (host) => {
        host.dir.set(dir);
        host.sheet.set(true);
      });
      await page.click('#period');
      await vi.waitFor(() =>
        expect(popup()!.getBoundingClientRect().bottom).toBeCloseTo(window.innerHeight, 0),
      );
      const tops = buttons().map((one) => Math.round(one.getBoundingClientRect().top));
      expect(new Set(tops).size).toBe(1);
      expect(group()!.getBoundingClientRect().bottom).toBeLessThan(
        el('[data-vc="content"]').getBoundingClientRect().top,
      );
      expect(popup()!.scrollWidth).toBeLessThanOrEqual(popup()!.clientWidth);
      expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(360);
      await expectAccessible();
    });

    it('do not move an inline calendar out of its place', async () => {
      const page = await Page.open(Inline, (host) => host.dir.set(dir));
      await page.click(preset('This month'));
      await expectAccessible();
      document.documentElement.setAttribute('data-bs-theme', 'dark');
      await expectAccessible();
      const wide = el('bs-datepicker').offsetWidth;
      await browser.viewport(360, 700);
      expect(el('bs-datepicker').offsetWidth).toBeLessThan(wide);
      const { left, right } = el('bs-calendar-view').getBoundingClientRect();
      expect(left).toBeGreaterThanOrEqual(0);
      expect(right).toBeLessThanOrEqual(360);
    });
  });
});
