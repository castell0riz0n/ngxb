import { TestBed } from '@angular/core/testing';
import { BsCalendar } from './calendars/calendar';
import { BsCalendarGregorian } from './calendars/gregorian';
import { BsCalendarHebrew } from './calendars/hebrew';
import { BsCalendarHijri } from './calendars/hijri';
import { BsCalendarJalali } from './calendars/jalali';
import { BsDateParserFormatter } from './parser-formatter';

const gregorian = new BsCalendarGregorian();
const jalali = new BsCalendarJalali();
const hebrew = new BsCalendarHebrew();
const d = (year: number, month: number, day: number) => ({ year, month, day });

describe('BsDateParserFormatter', () => {
  let parser: BsDateParserFormatter;
  beforeEach(() => (parser = TestBed.inject(BsDateParserFormatter)));

  it.each([
    '۱۴۰۵/۱۰/۰۴',
    '1405-10-4',
    '١٤٠٥.١٠.٠٤',
    '1405 10 04',
    '1405 / 10 / 04',
    '\u200F 1405/10/04 \u200E',
    '\u2067۱۴۰۵/۱۰/۰۴\u2069',
  ])('reads %j', (text) => {
    const ctx = { calendar: jalali, locale: 'fa' };
    expect(parser.parse(text, 'YYYY/MM/DD', ctx)).toEqual(d(1405, 10, 4));
  });

  it('checks the date against the calendar', () => {
    const ctx = { calendar: jalali, locale: 'fa' };
    expect(parser.parse('1403/12/30', 'YYYY/MM/DD', ctx)).toEqual(d(1403, 12, 30));
    expect(parser.parse('1404/12/30', 'YYYY/MM/DD', ctx)).toBeNull();
  });

  it.each(['05/10/04', '1405/10', '1405/10/04x', '14051/10/04', '1405/10/044', 'x', ''])(
    'rejects %j',
    (text) => {
      const ctx = { calendar: jalali, locale: 'fa' };
      expect(parser.parse(text, 'YYYY/MM/DD', ctx)).toBeNull();
    },
  );

  it.each<[string, string, BsCalendar, string, ReturnType<typeof d>]>([
    ['25 Dec 2026', 'DD MMM YYYY', gregorian, 'en', d(2026, 12, 25)],
    ['25 dec 2026', 'DD MMM YYYY', gregorian, 'en', d(2026, 12, 25)],
    ['December 25, 2026', 'MMMM D, YYYY', gregorian, 'en', d(2026, 12, 25)],
    ['۰۴ دی ۱۴۰۵', 'DD MMMM YYYY', jalali, 'fa', d(1405, 10, 4)],
    ['01 Adar II 5787', 'DD MMMM YYYY', hebrew, 'en', d(5787, 7, 1)],
    ['20261225', 'YYYYMMDD', gregorian, 'en', d(2026, 12, 25)],
  ])('reads %j as %s', (text, pattern, calendar, locale, expected) => {
    expect(parser.parse(text, pattern, { calendar, locale })).toEqual(expected);
  });

  it('writes the digits of the locale', () => {
    const date = d(1405, 10, 4);
    expect(parser.format(date, 'YYYY/MM/DD', { calendar: jalali, locale: 'fa' })).toBe(
      '۱۴۰۵/۱۰/۰۴',
    );
    expect(parser.format(date, 'YYYY/MM/DD', { calendar: jalali, locale: 'en' })).toBe(
      '1405/10/04',
    );
    expect(parser.format(date, 'D MMMM YYYY', { calendar: jalali, locale: 'en' })).toBe(
      '4 Dey 1405',
    );
  });

  it.each(['YYYY/MM/DD', 'D MMMM YYYY', 'DD-MMM-YYYY'])(
    'reads back what it writes: %s',
    (pattern) => {
      for (const calendar of [gregorian, jalali, hebrew, new BsCalendarHijri(1)]) {
        for (const locale of ['en', 'fa', 'ar-SA', 'he', 'fr', 'bn', 'mr']) {
          for (let jdn = 2461400; jdn < 2461800; jdn += 23) {
            const date = calendar.fromJulianDay(jdn);
            const text = parser.format(date, pattern, { calendar, locale });
            expect(parser.parse(text, pattern, { calendar, locale }), text).toEqual(date);
          }
        }
      }
    },
  );
});
