import { TestBed } from '@angular/core/testing';
import { BsCalendar } from './calendars/calendar';
import { BsCalendarGregorian } from './calendars/gregorian';
import { BsCalendarHebrew } from './calendars/hebrew';
import { BsCalendarHijri } from './calendars/hijri';
import { BsCalendarJalali } from './calendars/jalali';
import { ɵwithNumerals as withNumerals } from '@whiteink/ngxb';
import { BsDatepickerI18n } from './i18n';

class Unnamed extends BsCalendarGregorian {
  override readonly intlId = null;
}

describe('BsDatepickerI18n', () => {
  const jalali = new BsCalendarJalali();
  const hebrew = new BsCalendarHebrew();
  let i18n: BsDatepickerI18n;
  beforeEach(() => (i18n = TestBed.inject(BsDatepickerI18n)));

  it.each<[number, number, BsCalendar, string, string]>([
    [10, 1405, jalali, 'fa', 'دی'],
    [10, 1405, jalali, 'en', 'Dey'],
    [6, 5787, hebrew, 'en', 'Adar I'],
    [6, 5786, hebrew, 'en', 'Adar'],
    [9, 1448, new BsCalendarHijri(), 'en', 'Ramadan'],
    [9, 1448, new BsCalendarHijri(2), 'en', 'Ramadan'],
    [9, 1448, new BsCalendarHijri(-2), 'en', 'Ramadan'],
    [3, 2026, new Unnamed(), 'en', '3'],
  ])('names month %i of %i', (month, year, calendar, locale, expected) => {
    expect(i18n.getMonthFullName(month, year, { calendar, locale })).toBe(expected);
  });

  it('gives short month names', () => {
    const ctx = { calendar: new BsCalendarGregorian(), locale: 'en' };
    expect(i18n.getMonthShortName(12, 2026, ctx)).toBe('Dec');
  });

  it.each([
    ['fa', '۱۴۰۵'],
    ['en', '1405'],
    ['ar-SA', '١٤٠٥'],
    ['en-u-nu-arabext', '۱۴۰۵'],
  ])('writes years in the digits of %s', (locale, expected) => {
    expect(i18n.getYearNumerals(1405, { calendar: jalali, locale })).toBe(expected);
  });

  it('writes days in the digits of the locale', () => {
    const date = { year: 1405, month: 10, day: 4 };
    expect(i18n.getDayNumerals(date, { calendar: jalali, locale: 'fa' })).toBe('۴');
  });

  it('names weekdays, counting from Monday', () => {
    const ctx = (locale: string) => ({ calendar: jalali, locale });
    expect(i18n.getWeekdayLabel(5, 'narrow', ctx('fa'))).toBe('ج');
    expect(i18n.getWeekdayLabel(5, 'narrow', ctx('en'))).toBe('F');
    expect(i18n.getWeekdayLabel(1, 'long', ctx('en'))).toBe('Monday');
    expect(i18n.getWeekdayLabel(7, 'short', ctx('en'))).toBe('Sun');
  });

  it('withNumerals sets the digits of a locale', () => {
    expect(withNumerals('en-US', 'arabext')).toBe('en-US-u-nu-arabext');
    expect(withNumerals('fa', undefined)).toBe('fa');
  });
});
