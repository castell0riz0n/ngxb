import type { BsDirection } from '@whiteink/ngxb';

/** A date in some calendar. `year`, `month` and `day` all count from 1. */
export interface BsDateStruct {
  year: number;
  month: number;
  day: number;
}

export type BsPeriod = 'y' | 'm' | 'd';

export const div = (a: number, b: number) => Math.floor(a / b);
export const mod = (a: number, b: number) => a - b * Math.floor(a / b);

/** The Julian Day Number of 1970-01-01. */
const UNIX_EPOCH = 2440588;
const DAY_MS = 86_400_000;

/** The Julian Day Number of a Gregorian date, with the month counted from 1. */
export function gregorianToJulianDay(year: number, month: number, day: number): number {
  // Date.UTC() would read years below 100 as 19xx.
  return new Date(0).setUTCFullYear(year, month - 1, day) / DAY_MS + UNIX_EPOCH;
}

/** Midnight UTC on the given day. */
export function julianDayToUtcDate(jdn: number): Date {
  return new Date((jdn - UNIX_EPOCH) * DAY_MS);
}

export function julianDayToGregorian(jdn: number): BsDateStruct {
  const date = julianDayToUtcDate(jdn);
  return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1, day: date.getUTCDate() };
}

/** The day a `Date` falls on by the local clock. */
export function dateToJulianDay(date: Date): number {
  return gregorianToJulianDay(date.getFullYear(), date.getMonth() + 1, date.getDate());
}

/** Local midnight on the given day. */
export function julianDayToDate(jdn: number): Date {
  const { year, month, day } = julianDayToGregorian(jdn);
  const date = new Date(2000, 0, 1);
  date.setFullYear(year, month - 1, day);
  return date;
}

/**
 * A calendar system. Days are exchanged as Julian Day Numbers: whole numbers that name
 * the same day in every calendar.
 */
export abstract class BsCalendar {
  abstract readonly id: string;
  /** The usual direction for this calendar's readers. The picker itself follows the page. */
  abstract readonly defaultDir: BsDirection;
  /** The calendar's name in `Intl`, used for month names. `null` shows month numbers. */
  readonly intlId: string | null = null;

  abstract getMonths(year: number): number;
  abstract getDaysInMonth(year: number, month: number): number;
  abstract toJulianDay(date: BsDateStruct): number;
  abstract fromJulianDay(jdn: number): BsDateStruct;

  getDaysPerWeek(): number {
    return 7;
  }

  /** 1 = Monday … 7 = Sunday. */
  getFirstDayOfWeek(): number {
    return 1;
  }

  /** 1 = Monday … 7 = Sunday. */
  getDayOfWeek(date: BsDateStruct): number {
    return mod(this.toJulianDay(date), 7) + 1;
  }

  /** Today on the user's own clock. */
  getToday(): BsDateStruct {
    return this.fromGregorian(new Date());
  }

  /** Moving by month or year keeps the day, or uses the last day of a shorter month. */
  getNext(date: BsDateStruct, period: BsPeriod, count = 1): BsDateStruct {
    if (period === 'd') return this.fromJulianDay(this.toJulianDay(date) + count);
    let { year, month } = date;
    if (period === 'y') {
      year += count;
      month = this.getSameMonth(month, date.year, year);
    } else {
      month += count;
      while (month < 1) month += this.getMonths(--year);
      while (month > this.getMonths(year)) month -= this.getMonths(year++);
    }
    return { year, month, day: Math.min(date.day, this.getDaysInMonth(year, month)) };
  }

  getPrev(date: BsDateStruct, period: BsPeriod, count = 1): BsDateStruct {
    return this.getNext(date, period, -count);
  }

  isValid(date: BsDateStruct | null | undefined): boolean {
    if (!date) return false;
    const { year, month, day } = date;
    return (
      [year, month, day].every(Number.isInteger) &&
      month >= 1 &&
      month <= this.getMonths(year) &&
      day >= 1 &&
      day <= this.getDaysInMonth(year, month)
    );
  }

  /** Local midnight on the given date. */
  toGregorian(date: BsDateStruct): Date {
    return julianDayToDate(this.toJulianDay(date));
  }

  fromGregorian(date: Date): BsDateStruct {
    return this.fromJulianDay(dateToJulianDay(date));
  }

  /** The number that a month of one year has in another year. */
  protected getSameMonth(month: number, _fromYear: number, toYear: number): number {
    return Math.min(month, this.getMonths(toYear));
  }
}

export type BsCalendarInput = BsCalendar | (new () => BsCalendar);

const instances = new WeakMap<new () => BsCalendar, BsCalendar>();

export function resolveCalendar(input: BsCalendarInput): BsCalendar {
  if (typeof input !== 'function') return input;
  let calendar = instances.get(input);
  if (!calendar) instances.set(input, (calendar = new input()));
  return calendar;
}

/** The year whose first day is on or before `jdn`, found from a guess that is close to it. */
export function findYear(
  jdn: number,
  guess: number,
  startOfYear: (year: number) => number,
): number {
  let year = guess;
  while (startOfYear(year) > jdn) year--;
  while (startOfYear(year + 1) <= jdn) year++;
  return year;
}
