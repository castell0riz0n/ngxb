import type { BsDirection } from '@whiteink/ngxb';
import { BsCalendar, BsDateStruct, div, findYear, mod } from './calendar';

/** Years of the 33-year cycle that have 366 days. */
const LEAP_YEARS = [1, 5, 9, 13, 17, 22, 26, 30];

const startOfYear = (year: number) =>
  1947955 +
  div(year, 33) * 12053 +
  365 * mod(year, 33) +
  LEAP_YEARS.filter((leap) => leap < mod(year, 33)).length;

/** The Persian solar calendar, by the 33-year rule. Verified for the years 1200–1501. */
export class BsCalendarJalali extends BsCalendar {
  readonly id: string = 'jalali';
  readonly defaultDir: BsDirection = 'rtl';
  override readonly intlId: string | null = 'persian';

  override getFirstDayOfWeek(): number {
    return 6;
  }

  getMonths(): number {
    return 12;
  }

  getDaysInMonth(year: number, month: number): number {
    if (month <= 6) return 31;
    return month < 12 || LEAP_YEARS.includes(mod(year, 33)) ? 30 : 29;
  }

  toJulianDay({ year, month, day }: BsDateStruct): number {
    const daysBefore = month <= 7 ? (month - 1) * 31 : 186 + (month - 7) * 30;
    return startOfYear(year) + daysBefore + day - 1;
  }

  fromJulianDay(jdn: number): BsDateStruct {
    const year = findYear(jdn, div(jdn - 1947955, 365.2424242424), startOfYear);
    const index = jdn - startOfYear(year);
    return index < 186
      ? { year, month: div(index, 31) + 1, day: (index % 31) + 1 }
      : { year, month: div(index - 186, 30) + 7, day: ((index - 186) % 30) + 1 };
  }
}
