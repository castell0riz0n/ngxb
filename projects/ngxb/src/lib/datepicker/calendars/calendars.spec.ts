import { BsCalendar, BsDateStruct, resolveCalendar } from './calendar';
import { BsCalendarGregorian } from './gregorian';
import { BsCalendarHebrew } from './hebrew';
import { BsCalendarHijri } from './hijri';
import { BsCalendarJalali } from './jalali';

const gregorian = new BsCalendarGregorian();
const jalali = new BsCalendarJalali();
const hijri = new BsCalendarHijri();
const hebrew = new BsCalendarHebrew();
const d = (year: number, month: number, day: number): BsDateStruct => ({ year, month, day });

const FIRST = 2415021; // 1900-01-01
const LAST = 2488069; // 2099-12-31

describe('calendars', () => {
  it.each<[number, BsDateStruct, BsDateStruct, BsDateStruct, BsDateStruct]>([
    [2461400, d(2026, 12, 25), d(1405, 10, 4), d(1448, 7, 15), d(5787, 4, 15)],
    [2460755, d(2025, 3, 20), d(1403, 12, 30), d(1446, 9, 20), d(5785, 6, 20)],
    [2460756, d(2025, 3, 21), d(1404, 1, 1), d(1446, 9, 21), d(5785, 6, 21)],
    [2461296, d(2026, 9, 12), d(1405, 6, 21), d(1448, 3, 29), d(5787, 1, 1)],
    [2451545, d(2000, 1, 1), d(1378, 10, 11), d(1420, 9, 24), d(5760, 4, 23)],
  ])('converts day %i both ways', (jdn, ...dates) => {
    [gregorian, jalali, hijri, hebrew].forEach((calendar, i) => {
      expect(calendar.fromJulianDay(jdn)).toEqual(dates[i]);
      expect(calendar.toJulianDay(dates[i])).toBe(jdn);
    });
  });

  it.each<[string, BsCalendar]>([
    ['Gregorian', gregorian],
    ['Jalali', jalali],
    ['Hijri', hijri],
    ['Hebrew', hebrew],
  ])('%s: every day 1900–2099 round-trips, matches Intl and fits its month', (_, calendar) => {
    const intl = new Intl.DateTimeFormat(`en-u-ca-${calendar.intlId}-nu-latn`, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      timeZone: 'UTC',
    });
    const wrong: number[] = [];
    let previous = calendar.fromJulianDay(FIRST - 1);
    for (let jdn = FIRST; jdn <= LAST; jdn++) {
      const date = calendar.fromJulianDay(jdn);
      const parts = intl.formatToParts(new Date((jdn - 2440588) * 86_400_000));
      const part = (...types: string[]) => Number(parts.find((p) => types.includes(p.type))?.value);
      const startsMonth = date.day === 1;
      if (
        calendar.toJulianDay(date) !== jdn ||
        part('year', 'relatedYear') !== date.year ||
        part('day') !== date.day ||
        startsMonth !== (previous.day === calendar.getDaysInMonth(previous.year, previous.month)) ||
        (startsMonth &&
          date.month !==
            (previous.month === calendar.getMonths(previous.year) ? 1 : previous.month + 1))
      ) {
        wrong.push(jdn);
      }
      previous = date;
    }
    expect(wrong).toEqual([]);
  });

  it('knows Jalali leap years', () => {
    expect(jalali.getDaysInMonth(1403, 12)).toBe(30);
    expect(jalali.getDaysInMonth(1404, 12)).toBe(29);
  });

  it('counts Hebrew months', () => {
    expect(hebrew.getMonths(5786)).toBe(12);
    expect(hebrew.getMonths(5787)).toBe(13);
  });

  it('handles Gregorian years below 100', () => {
    expect(gregorian.fromJulianDay(gregorian.toJulianDay(d(99, 2, 28)))).toEqual(d(99, 2, 28));
    expect(gregorian.getDaysInMonth(96, 2)).toBe(29);
  });

  it('gives ISO weekdays', () => {
    expect(gregorian.getDayOfWeek(d(2026, 12, 25))).toBe(5);
    expect(jalali.getDayOfWeek(d(1405, 10, 4))).toBe(5);
    expect(gregorian.getDayOfWeek(d(2026, 12, 27))).toBe(7);
  });

  it('moves by day, month and year in both directions', () => {
    expect(gregorian.getNext(d(2026, 12, 31), 'd')).toEqual(d(2027, 1, 1));
    expect(gregorian.getPrev(d(2027, 1, 1), 'd')).toEqual(d(2026, 12, 31));
    expect(gregorian.getNext(d(2026, 11, 5), 'm', 14)).toEqual(d(2028, 1, 5));
    expect(gregorian.getPrev(d(2027, 1, 5), 'm')).toEqual(d(2026, 12, 5));
    expect(gregorian.getPrev(d(2027, 1, 5), 'y', 2)).toEqual(d(2025, 1, 5));
    expect(hebrew.getNext(d(5787, 13, 1), 'm')).toEqual(d(5788, 1, 1));
    expect(hebrew.getPrev(d(5788, 1, 1), 'm')).toEqual(d(5787, 13, 1));
  });

  it('uses the last day when a month is shorter', () => {
    expect(gregorian.getNext(d(2026, 1, 31), 'm')).toEqual(d(2026, 2, 28));
    expect(jalali.getNext(d(1403, 12, 30), 'y')).toEqual(d(1404, 12, 29));
  });

  it('keeps Hebrew month identity across years', () => {
    expect(hebrew.getNext(d(5786, 7, 1), 'y')).toEqual(d(5787, 8, 1));
    expect(hebrew.getNext(d(5786, 6, 1), 'y')).toEqual(d(5787, 7, 1));
    expect(hebrew.getNext(d(5787, 6, 1), 'y')).toEqual(d(5788, 6, 1));
    expect(hebrew.getNext(d(5787, 7, 1), 'y')).toEqual(d(5788, 6, 1));
    expect(hebrew.getPrev(d(5787, 8, 1), 'y')).toEqual(d(5786, 7, 1));
  });

  it('shifts Hijri by its offset', () => {
    const shifted = new BsCalendarHijri(1);
    expect(shifted.fromJulianDay(2461400)).toEqual(d(1448, 7, 16));
    expect(shifted.toJulianDay(d(1448, 7, 16))).toBe(2461400);
  });

  it('rejects a Hijri offset beyond two days', () => {
    expect(() => new BsCalendarHijri(3 as 2)).toThrow(RangeError);
  });

  it('rejects impossible dates', () => {
    expect(gregorian.isValid(null)).toBe(false);
    expect(gregorian.isValid(d(2026, 0, 1))).toBe(false);
    expect(gregorian.isValid(d(2026, 2, 29))).toBe(false);
    expect(gregorian.isValid(d(2026, 1, 1.5))).toBe(false);
    expect(hebrew.isValid(d(5786, 13, 1))).toBe(false);
    expect(hebrew.isValid(d(5787, 13, 1))).toBe(true);
    expect(jalali.isValid(d(1404, 12, 30))).toBe(false);
  });

  it('converts to and from Gregorian', () => {
    expect(jalali.toGregorian(d(1405, 10, 4))).toEqual(new Date(2026, 11, 25));
    expect(jalali.fromGregorian(new Date(2026, 11, 25, 23, 30))).toEqual(d(1405, 10, 4));
  });

  it('takes today from the local date', () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 25, 23, 30) });
    expect(gregorian.getToday()).toEqual(d(2026, 12, 25));
    expect(jalali.getToday()).toEqual(d(1405, 10, 4));
    vi.useRealTimers();
  });

  it('starts the week on the usual day', () => {
    const first = [gregorian, jalali, hijri, hebrew].map((calendar) =>
      calendar.getFirstDayOfWeek(),
    );
    expect(first).toEqual([1, 6, 6, 7]);
  });

  it('returns one instance per class from resolveCalendar', () => {
    expect(resolveCalendar(BsCalendarJalali)).toBeInstanceOf(BsCalendarJalali);
    expect(resolveCalendar(BsCalendarJalali)).toBe(resolveCalendar(BsCalendarJalali));
    expect(resolveCalendar(hijri)).toBe(hijri);
  });
});
