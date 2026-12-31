import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideBsConfig } from '@whiteink/ngxb';
import { BsCalendarHijri, BsCalendarJalali } from '@whiteink/ngxb/datepicker';
import { BsCalendarName, BsDateTimeConfig, BsDateTimeInput, BsDateTimeService } from './public-api';

const open = (datetime: BsDateTimeConfig = {}, locale = 'en') => {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ providers: [provideBsConfig({ datetime, locale })] });
  return TestBed.inject(BsDateTimeService);
};
const MOMENT = '2026-12-27T05:24:00.000Z';
/** Newer versions of ICU write narrow spaces. */
const plain = (text: string) => text.replace(/[\s\u200e\u200f]/g, ' ');

describe('reading', () => {
  it.each<[string, BsDateTimeInput]>([
    ['a Date', new Date(MOMENT)],
    ['milliseconds', Date.parse(MOMENT)],
    ['seconds', { unix: Date.parse(MOMENT) / 1000 }],
    ['UTC', '2026-12-27T05:24:00Z'],
    ['an offset', '2026-12-27T07:24:00+02:00'],
    ['Persian digits', '۲۰۲۶-۱۲-۲۷T۰۵:۲۴'],
    ['Arabic digits', '٢٠٢٦/١٢/٢٧ ٠٥:٢٤'],
    ['parts', { year: 2026, month: 12, day: 27, hour: 5, minute: 24 }],
    ['Jalali parts', { year: 1405, month: 10, day: 6, hour: 5, minute: 24, calendar: 'persian' }],
  ])('%s', (_, input) => {
    expect(open().toUtcIso(input)).toBe(MOMENT);
  });

  it.each([
    'x',
    '',
    '2026-02-30',
    '2026-12-27T25:00',
    NaN,
    new Date(NaN),
    { year: 2026, month: 13, day: 1 },
    { year: 2026, month: 1, day: 1, hour: 24 },
    { year: 1404, month: 12, day: 30, calendar: 'jalali' as const },
    {} as never,
  ])('says that %j is no date', (input) => {
    expect(open().isValid(input)).toBe(false);
    expect(() => open().toUtc(input)).toThrow(RangeError);
    expect(open().isValid(null)).toBe(false);
  });

  it('says what it does not know', () => {
    expect(() => open().convertCalendar(0, 'mayan' as never)).toThrow('mayan');
    expect(() => open().convertCalendar(0, 'toString' as never)).toThrow('toString');
    expect(() => open().format(0, { timeZone: 'Mars/Base' })).toThrow(RangeError);
  });
});

describe('zones', () => {
  it('only a text without a zone depends on where it is read', () => {
    const service = open({ timeZone: 'Asia/Tehran' });
    expect(service.toUtc('2026-12-27T10:00').toISOString()).toBe('2026-12-27T10:00:00.000Z');
    expect(service.toLocal('2026-12-27T10:00').toISOString()).toBe('2026-12-27T06:30:00.000Z');
    expect(service.toLocal(MOMENT).toISOString()).toBe(MOMENT);
    expect(open().toLocal('2026-12-27T10:00')).toEqual(new Date(2026, 11, 27, 10));
  });

  it.each([
    ['Asia/Kathmandu', '2026-12-27T11:09:00+05:45', 345],
    ['Asia/Tehran', '2026-12-27T08:54:00+03:30', 210],
    ['America/St_Johns', '2026-12-27T01:54:00-03:30', -210],
    ['UTC', '2026-12-27T05:24:00+00:00', 0],
  ])('%s', (timeZone, iso, minutes) => {
    const service = open();
    expect(service.toLocalIso(MOMENT, timeZone)).toBe(iso);
    expect(service.getTimeZoneOffsetMinutes(MOMENT, timeZone)).toBe(minutes);
    const parts = service.fromUtcToTimezone(MOMENT, timeZone);
    expect(service.fromTimezoneToUtc(parts, timeZone).toISOString()).toBe(MOMENT);
  });

  it('knows a time that is left out, and one that comes twice', () => {
    const at = (text: string) => open().fromTimezoneToUtc(text, 'Europe/Berlin').toISOString();
    expect(at('2026-03-29T02:30')).toBe('2026-03-29T01:30:00.000Z');
    expect(at('2026-10-25T02:30')).toBe('2026-10-25T00:30:00.000Z');
    expect(at('2026-10-25T03:00')).toBe('2026-10-25T02:00:00.000Z');
  });

  it('lists them', () => {
    const service = open();
    expect(service.listSupportedTimeZones()).toEqual(
      expect.arrayContaining(['UTC', 'Asia/Tehran']),
    );
    expect(service.getBrowserTimeZone()).toBeTruthy();
    vi.spyOn(Intl, 'supportedValuesOf').mockImplementation(undefined as never);
    (Intl as { supportedValuesOf?: unknown }).supportedValuesOf = undefined;
    expect(service.listSupportedTimeZones()).toContain('UTC');
    vi.restoreAllMocks();
  });
});

describe('days', () => {
  it('begin when clocks go forward at midnight, and end when they go back', () => {
    const service = open({ timeZone: 'America/Sao_Paulo' });
    expect(service.startOfDay('2018-11-04T12:00').toISOString()).toBe('2018-11-04T03:00:00.000Z');
    expect(service.endOfDay('2018-02-17T12:00').toISOString()).toBe('2018-02-18T02:59:59.999Z');
    expect(service.startOfDay(MOMENT, { useUtc: true }).toISOString()).toBe(
      '2026-12-27T00:00:00.000Z',
    );
  });

  it('are the same or not, by the clocks there', () => {
    const [a, b] = ['2026-12-27T22:00Z', '2026-12-28T01:00Z'];
    expect(open().isSameDay(a, b, { timeZone: 'Asia/Tehran' })).toBe(true);
    expect(open().isSameDay(a, b, { useUtc: true })).toBe(false);
  });
});

describe('add', () => {
  const add = (...args: Parameters<BsDateTimeService['add']>) =>
    open({ timeZone: 'Europe/Berlin' })
      .add(...args)
      .toISOString();

  it('days keep the time on the wall, and hours are exact', () => {
    expect(add('2026-03-28T12:00', 1, 'day')).toBe('2026-03-29T10:00:00.000Z');
    expect(add('2026-03-28T12:00', 24, 'hour')).toBe('2026-03-29T11:00:00.000Z');
    expect(add('2026-03-28T12:00', -1, 'week')).toBe('2026-03-21T11:00:00.000Z');
    expect(add('2026-01-01T00:00Z', 1.5, 'minute')).toBe('2026-01-01T00:01:30.000Z');
  });

  it('months end earlier, and nothing changes nothing', () => {
    const options = { useUtc: true };
    expect(add('2026-01-31', 1, 'month', options)).toBe('2026-02-28T00:00:00.000Z');
    expect(add('2024-02-29', 1, 'year', options)).toBe('2025-02-28T00:00:00.000Z');
    // The second 2:30 of that night.
    expect(add('2026-10-25T01:30Z', 0, 'day')).toBe('2026-10-25T01:30:00.000Z');
    expect(() => add('2026-01-31', 0.5, 'month')).toThrow(RangeError);
  });

  it('counts the months of other calendars', () => {
    const start = { year: 1405, month: 6, day: 31, calendar: 'persian' } as const;
    const service = open({ calendar: 'persian', timeZone: 'UTC' });
    expect(service.convertCalendar(service.add(start, 1, 'month'), 'persian')).toMatchObject({
      year: 1405,
      month: 7,
      day: 30,
    });
  });
});

describe('weeks', () => {
  const service = () => open({ timeZone: 'UTC' });

  it.each([
    ['2026-12-27', 2026, 52],
    ['2027-01-01', 2026, 53],
    ['2027-01-04', 2027, 1],
    ['2024-12-30', 2025, 1],
    ['2021-01-03', 2020, 53],
  ])('%s is in ISO week %d-%d', (day, year, week) => {
    expect(service().getWeek(day)).toEqual({ year, week });
  });

  it('are as people count them elsewhere', () => {
    const us = { firstDayOfWeek: 7 };
    expect(service().getWeek('2027-01-01', us)).toEqual({ year: 2027, week: 1 });
    expect(service().getWeek('2026-12-26', us)).toEqual({ year: 2026, week: 52 });
    // Nouruz 1405 is a Saturday, on which weeks begin, and Nouruz 1406 a Sunday.
    const persian = { calendar: 'persian' } as const;
    expect(service().getWeek('2026-03-21', persian)).toEqual({ year: 1405, week: 1 });
    expect(service().getWeek('2026-03-28', persian)).toEqual({ year: 1405, week: 2 });
    expect(service().getWeek('2027-03-20', persian)).toEqual({ year: 1406, week: 1 });
    expect(service().getWeek('2026-12-31', { minimalDays: 1 })).toEqual({ year: 2027, week: 1 });
  });

  it('are 52 or 53', () => {
    expect(service().getWeeksInYear('2026-06-01')).toBe(53);
    expect(service().getWeeksInYear('2027-01-01')).toBe(53);
    expect(service().getWeeksInYear('2027-06-01')).toBe(52);
  });

  // In every calendar, for twenty years: the next day is in the same week or in the next one.
  it.each(['gregorian', 'persian', 'hijri', 'hebrew'] as const)(
    'follow each other, %s',
    (calendar) => {
      const dates = service();
      const options = { calendar, useUtc: true };
      let last = dates.getWeek(Date.UTC(2019, 11, 31), options);
      for (let ms = Date.UTC(2020, 0, 1); ms < Date.UTC(2040, 0, 1); ms += 86_400_000) {
        const next = dates.getWeek(ms, options);
        if (dates.startOf(ms, 'week', options).getTime() !== ms) expect(next).toEqual(last);
        else if (next.year === last.year) expect(next.week).toBe(last.week + 1);
        else {
          expect(next).toEqual({ year: last.year + 1, week: 1 });
          expect(dates.getWeeksInYear(ms - 1, options)).toBe(last.week);
        }
        last = next;
      }
    },
  );

  it('have names and numbers for their days', () => {
    const dates = service();
    expect(dates.getWeekday('2026-12-27')).toBe(7);
    expect(dates.getWeekday('2026-12-27T22:00Z', { timeZone: 'Asia/Tehran' })).toBe(1);
    expect(dates.getWeekdayName('2026-12-27')).toBe('Sunday');
    expect(dates.getWeekdayName('2026-12-27', { locale: 'fa' })).toBe('یکشنبه');
    expect(dates.getWeekdayNames({ style: 'short' })).toEqual([
      'Mon',
      'Tue',
      'Wed',
      'Thu',
      'Fri',
      'Sat',
      'Sun',
    ]);
    expect(dates.getWeekdayNames({ calendar: 'persian', locale: 'fa' })[0]).toBe('شنبه');
    expect(dates.getWeekdayNames({ firstDayOfWeek: 7 })[0]).toBe('Sunday');
  });

  it('have days off', () => {
    const off = (day: string, options = {}) => service().isWeekend(day, options);
    // The 25th is a Friday.
    expect(['25', '26', '27', '28'].map((day) => off(`2026-12-${day}`))).toEqual([
      false,
      true,
      true,
      false,
    ]);
    expect(off('2026-12-25', { calendar: 'persian' })).toBe(true);
    expect(off('2026-12-26', { calendar: 'persian' })).toBe(false);
    expect(off('2026-12-25', { calendar: 'hebrew' })).toBe(true);
    expect(off('2026-12-24', { weekendDays: [4, 5] })).toBe(true);
  });
});

describe('business days', () => {
  // Friday the 25th is a holiday here, and the weekend comes after it.
  const options = { holidays: ['2026-12-25'], timeZone: 'Europe/Berlin' };
  const iso = (date: Date) => date.toISOString();

  it('are neither weekends nor holidays', () => {
    const dates = open();
    const works = (day: string, more = {}) => dates.isBusinessDay(day, { ...options, ...more });
    expect(['24', '25', '26', '27', '28'].map((day) => works(`2026-12-${day}`))).toEqual([
      true,
      false,
      false,
      false,
      true,
    ]);
    expect(works('2026-12-25', { holidays: [] })).toBe(true);
    expect(works('2026-12-28', { holidays: (day: string) => day.endsWith('-28') })).toBe(false);
    expect(works('2026-12-26', { weekendDays: [] })).toBe(true);
    // The day there, and not here: it is Monday in Tokyo by then.
    expect(works('2026-12-27T20:00Z', { timeZone: 'Asia/Tokyo' })).toBe(true);
    expect(works('2026-12-27T20:00Z')).toBe(false);
  });

  it('can be added, at the same time on the clock', () => {
    const dates = open();
    const add = (from: string, amount: number, more = {}) =>
      iso(dates.addBusinessDays(from, amount, { ...options, ...more }));
    expect(add('2026-12-24T10:00', 1)).toBe('2026-12-28T09:00:00.000Z');
    expect(add('2026-12-28T10:00', -1)).toBe('2026-12-24T09:00:00.000Z');
    expect(add('2026-12-26T10:00', 0)).toBe('2026-12-26T09:00:00.000Z');
    expect(add('2026-12-26T10:00', 1)).toBe('2026-12-28T09:00:00.000Z');
    // Over the change to summer time.
    expect(add('2026-03-27T10:00', 1)).toBe('2026-03-30T08:00:00.000Z');
    expect(() => add('2026-12-24', 1.5)).toThrow(RangeError);
    expect(() => add('2026-12-24', 1, { weekendDays: [1, 2, 3, 4, 5, 6, 7] })).toThrow(RangeError);
    expect(() => add('2026-12-24', 1, { holidays: ['25.12.2026'] })).toThrow('25.12.2026');
  });

  it('can be counted, with the first and without the last', () => {
    const dates = open();
    const between = (a: string, b: string) => dates.businessDaysBetween(a, b, options);
    expect(between('2026-12-24', '2026-12-28')).toBe(1);
    expect(between('2026-12-21', '2027-01-01')).toBe(8);
    expect(between('2027-01-01', '2026-12-21')).toBe(-8);
    expect(between('2026-12-26', '2026-12-27T23:00')).toBe(0);
  });

  it('follow the settings', () => {
    const dates = open({ weekendDays: [5], holidays: ['2026-12-26'] });
    expect(dates.isWeekend('2026-12-26')).toBe(false);
    expect(dates.isWeekend('2026-12-25')).toBe(true);
    expect(dates.isBusinessDay('2026-12-26')).toBe(false);
    expect(dates.isBusinessDay('2026-12-27')).toBe(true);
  });
});

describe('months, quarters and years', () => {
  const options = (calendar: BsCalendarName) => ({ calendar, useUtc: true });

  it('have names in every calendar', () => {
    const service = open();
    const day = '2026-12-27';
    expect(service.getMonthName(day)).toBe('December');
    expect(service.getMonthName(day, { calendar: 'persian', locale: 'fa' })).toBe('دی');
    // Rajab begins two days earlier in this one, and Intl does not know that.
    const early = { calendar: new BsCalendarHijri(2) };
    expect(service.getMonthName('2026-12-09', { ...early, useUtc: true })).toBe('Rajab');
    expect(service.getMonthNames({ style: 'short' })).toHaveLength(12);
    expect(service.getMonthNames({ calendar: 'persian', locale: 'fa' })[0]).toBe('فروردین');
    expect(service.getMonthNames({ calendar: 'hebrew', year: 5787 })).toHaveLength(13);
    expect(service.getMonthNames({ calendar: 'hebrew', year: 5788 })).toHaveLength(12);
  });

  it('count their days', () => {
    const service = open();
    const day = '2026-12-27';
    expect(service.getDayOfYear(day)).toBe(361);
    expect(service.getDayOfYear(day, options('persian'))).toBe(6 * 31 + 3 * 30 + 6);
    expect(service.getDaysInMonth(day)).toBe(31);
    expect(service.getDaysInMonth(day, options('persian'))).toBe(30);
    expect(service.getDaysInYear(day)).toBe(365);
    expect(service.getQuarter(day)).toBe(4);
    expect(
      service.getQuarter({ year: 5787, month: 13, day: 1, calendar: 'hebrew' }, options('hebrew')),
    ).toBe(4);
  });

  it.each<[BsCalendarName, number[]]>([
    ['gregorian', [2024, 2028, 2032]],
    ['persian', [1403, 1408, 1412]],
    ['hijri', [1445, 1447, 1450, 1453]],
    ['hebrew', [5784, 5787, 5790, 5793]],
  ])('knows the leap years, %s', (calendar, leap) => {
    const service = open();
    const years = Array.from({ length: leap.at(-1)! - leap[0] + 1 }, (_, i) => leap[0] + i);
    const found = years.filter((year) =>
      service.isLeapYear({ year, month: 5, day: 1, calendar }, options(calendar)),
    );
    expect(found).toEqual(leap);
  });

  it.each([
    ['year', '2026-01-01', '2026-12-31'],
    ['quarter', '2026-10-01', '2026-12-31'],
    ['month', '2026-12-01', '2026-12-31'],
    ['week', '2026-12-21', '2026-12-27'],
    ['day', '2026-12-27', '2026-12-27'],
  ] as const)('begins and ends a %s', (unit, first, last) => {
    const service = open({ timeZone: 'UTC' });
    expect(service.startOf(MOMENT, unit).toISOString()).toBe(`${first}T00:00:00.000Z`);
    expect(service.endOf(MOMENT, unit).toISOString()).toBe(`${last}T23:59:59.999Z`);
  });

  it('begins and ends them in other calendars and zones', () => {
    const service = open();
    const there = { calendar: 'persian', timeZone: 'Asia/Tehran' } as const;
    const show = (date: Date) => service.toLocalIso(date, 'Asia/Tehran').slice(0, 16);
    expect(show(service.startOf(MOMENT, 'year', there))).toBe('2026-03-21T00:00');
    expect(show(service.endOf(MOMENT, 'quarter', there))).toBe('2027-03-20T23:59');
    expect(show(service.startOf(MOMENT, 'week', there))).toBe('2026-12-26T00:00');
    // The last quarter of a Hebrew leap year has four months.
    const late = { year: 5787, month: 13, day: 1, calendar: 'hebrew' } as const;
    const [start, end] = [
      service.startOf(late, 'quarter', options('hebrew')),
      service.endOf(late, 'quarter', options('hebrew')),
    ].map((date) => service.convertCalendar(date, 'hebrew', { useUtc: true }));
    expect(start).toMatchObject({ month: 10, day: 1 });
    expect(end).toMatchObject({ month: 13, day: 29 });
    expect(
      service.startOf('2018-11-04T12:00', 'day', { timeZone: 'America/Sao_Paulo' }).getTime(),
    ).toBe(service.startOfDay('2018-11-04T12:00', { timeZone: 'America/Sao_Paulo' }).getTime());
  });
});

describe('diff', () => {
  const diff = (...[from, to, unit, more]: Parameters<BsDateTimeService['diff']>) =>
    open({ timeZone: 'Europe/Berlin' }).diff(from, to, unit, more);

  it('counts whole units, both ways', () => {
    expect(diff('2000-12-28', '2026-12-27', 'year')).toBe(25);
    expect(diff('2000-12-27', '2026-12-27', 'year')).toBe(26);
    expect(diff('2026-12-27', '2000-12-28', 'year')).toBe(-25);
    expect(diff('2026-01-31', '2026-02-28', 'month')).toBe(1);
    expect(diff('2026-01-15', '2026-12-14', 'quarter')).toBe(3);
    expect(diff('2026-12-01', '2026-12-27', 'week')).toBe(3);
    expect(diff('2026-12-26T23:00', '2026-12-27T01:00', 'day')).toBe(0);
    expect(diff('2026-12-27', '2026-12-27', 'day')).toBe(0);
    expect(Object.is(diff('2026-12-27T01:00', '2026-12-27', 'day'), 0)).toBe(true);
    expect(diff('2026-12-27T01:59', '2026-12-27', 'hour')).toBe(-1);
  });

  it('counts days on the wall and exact hours over summer time', () => {
    expect(diff('2026-03-28T12:00', '2026-03-29T12:00', 'day')).toBe(1);
    expect(diff('2026-03-28T12:00', '2026-03-29T12:00', 'hour')).toBe(23);
  });

  it.each(['gregorian', 'persian', 'hijri', 'hebrew'] as const)(
    'is what add adds, %s',
    (calendar) => {
      const service = open();
      const more = { calendar, useUtc: true };
      for (const unit of ['year', 'quarter', 'month', 'week', 'day'] as const)
        for (const count of [-250, -13, -1, 0, 1, 7, 100]) {
          const to = service.add('2024-02-10', count, unit, more);
          expect(service.diff('2024-02-10', to, unit, more), `${count} ${unit}`).toBe(count);
        }
    },
  );

  it('knows today', () => {
    const service = open();
    expect(service.isToday(new Date())).toBe(true);
    expect(service.isToday(Date.now() - 3 * 86_400_000)).toBe(false);
  });
});

describe('calendars', () => {
  it('gives a date that it understands again', () => {
    const service = open();
    const day = service.convertCalendar(MOMENT, 'persian', { useUtc: true });
    expect(day).toEqual({ year: 1405, month: 10, day: 6, calendar: 'persian' });
    expect(service.toUtcIso(day)).toBe('2026-12-27T00:00:00.000Z');
    expect(service.convertCalendar(MOMENT, BsCalendarJalali)).toMatchObject({ year: 1405 });
    const late = service.convertCalendar('2026-12-27T22:00Z', 'gregorian', {
      timeZone: 'Asia/Tehran',
    });
    expect(late).toMatchObject({ day: 28 });
    expect(service.fromUtcToTimezone(MOMENT, 'UTC', 'hebrew')).toMatchObject({
      year: 5787,
      month: 4,
      day: 17,
      hour: 5,
      calendar: 'hebrew',
    });
  });

  // Every day of thirty years, against what the browser says.
  it.each<[BsCalendarName, string]>([
    ['persian', 'persian'],
    ['hijri', 'islamic-civil'],
    ['islamic-umalqura', 'islamic-umalqura'],
  ])('%s is as in Intl', (calendar, intl) => {
    const service = open();
    const format = new Intl.DateTimeFormat(`en-u-ca-${intl}-nu-latn`, {
      timeZone: 'UTC',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
    });
    const wrong: string[] = [];
    const end = Date.UTC(2041, 2, 20);
    for (let ms = Date.UTC(2011, 2, 21); ms <= end; ms += 86_400_000) {
      const parts = Object.fromEntries(
        format.formatToParts(ms).map(({ type, value }) => [type, Number(value)]),
      );
      const { year, month, day } = service.convertCalendar(ms, calendar, { useUtc: true });
      const isSame = year === parts['year'] && month === parts['month'] && day === parts['day'];
      if (!isSame) wrong.push(new Date(ms).toISOString());
    }
    expect(wrong).toEqual([]);
  });

  it('Umm al-Qura goes there and back', () => {
    const service = open();
    for (let year = 1300; year <= 1600; year += 3)
      for (let month = 1; month <= 12; month++) {
        const date = { year, month, day: 29, calendar: 'islamic-umalqura' } as const;
        const there = service.toUtc(date);
        expect(service.convertCalendar(there, 'islamic-umalqura', { useUtc: true })).toEqual(date);
      }
  });
});

describe('writing', () => {
  it('takes the options of Intl, and names of calendars', () => {
    const service = open({ timeZone: 'UTC' });
    expect(plain(service.format(MOMENT))).toBe('Dec 27, 2026, 5:24 AM');
    expect(service.format(MOMENT, { year: 'numeric' })).toBe('2026');
    expect(service.format(MOMENT, { locale: 'fa', dateStyle: 'long' })).toBe('۶ دی ۱۴۰۵');
    const options = { locale: 'fa', dateStyle: 'short', numberingSystem: 'latn' } as const;
    expect(service.format(MOMENT, options)).toBe('1405/10/6');
    expect(service.format(MOMENT, { ...options, calendar: 'gregorian' })).toContain('2026');
    const hijri = { calendar: BsCalendarHijri, locale: 'en', dateStyle: 'long' } as const;
    expect(service.format(MOMENT, hijri)).toContain('Rajab');
    expect(plain(service.format(MOMENT, { timeZone: 'Asia/Tehran', timeStyle: 'short' }))).toBe(
      '8:54 AM',
    );
  });

  it.each([
    [0, 'now'],
    [-2 * 3600, '2 hours ago'],
    [-59.6 * 60, '1 hour ago'],
    [59.4, 'in 59 seconds'],
    [59.6, 'in 1 minute'],
    [3 * 86400, 'in 3 days'],
    [23.7 * 3600, 'in 1 day'],
    [-32 * 86400, '1 month ago'],
    [-13 * 86400, '2 weeks ago'],
    [360 * 86400, 'in 1 year'],
  ])('%d seconds are %s', (seconds, text) => {
    const base = Date.parse(MOMENT);
    expect(open().formatRelative(base + seconds * 1000, base)).toBe(text);
  });

  it('is relative in other languages, too', () => {
    const service = open({}, 'fa');
    const base = Date.parse(MOMENT);
    expect(service.formatRelative(base - 7_200_000, base)).toBe('۲ ساعت پیش');
    const yesterday = service.formatRelative(base - 86_400_000, base, 'en', { numeric: 'auto' });
    expect(yesterday).toBe('yesterday');
  });
});

describe('now', () => {
  afterEach(() => void vi.useRealTimers());

  it('goes on each minute', () => {
    vi.useFakeTimers({ now: Date.parse(MOMENT) });
    const { now } = open();
    vi.advanceTimersByTime(60_000);
    expect(now().toISOString()).toBe('2026-12-27T05:25:00.000Z');
    TestBed.resetTestingModule();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('stands still on a server', () => {
    vi.useFakeTimers();
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    expect(TestBed.inject(BsDateTimeService).now()).toEqual(new Date());
    expect(vi.getTimerCount()).toBe(0);
  });
});
