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
