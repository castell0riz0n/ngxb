import type { BsDirection } from '@whiteink/ngxb';
import { BsCalendar, BsDateStruct, div, findYear, mod } from './calendar';

const isLeap = (year: number) => mod(7 * year + 1, 19) < 7;

/** Days from the epoch to the new moon of Tishri, after the weekday postponements. */
const elapsedDays = (year: number) => {
  const months = div(235 * year - 234, 19);
  const parts = 12084 + 13753 * months;
  const day = months * 29 + div(parts, 25920);
  return mod(3 * (day + 1), 7) < 3 ? day + 1 : day;
};

const startOfYear = (year: number) => {
  const [before, current, after] = [year - 1, year, year + 1].map(elapsedDays);
  // Two further postponements keep every year to one of the six allowed lengths.
  const delay = after - current === 356 ? 2 : current - before === 382 ? 1 : 0;
  return 347998 + current + delay;
};

const monthLengths = (year: number) => {
  const kind = (startOfYear(year + 1) - startOfYear(year)) % 10; // 3 short, 4 regular, 5 long
  const heshvan = kind === 5 ? 30 : 29;
  const kislev = kind === 3 ? 29 : 30;
  const adar = isLeap(year) ? [30, 29] : [29];
  return [30, heshvan, kislev, 29, 30, ...adar, 30, 29, 30, 29, 30, 29];
};

/** Month 1 is Tishri. In leap years month 6 is Adar I and month 7 is Adar II. */
export class BsCalendarHebrew extends BsCalendar {
  readonly id: string = 'hebrew';
  readonly defaultDir: BsDirection = 'rtl';
  override readonly intlId: string | null = 'hebrew';

  override getFirstDayOfWeek(): number {
    return 7;
  }

  getMonths(year: number): number {
    return isLeap(year) ? 13 : 12;
  }

  getDaysInMonth(year: number, month: number): number {
    return monthLengths(year)[month - 1];
  }

  toJulianDay({ year, month, day }: BsDateStruct): number {
    const before = monthLengths(year).slice(0, month - 1);
    return startOfYear(year) + before.reduce((sum, days) => sum + days, 0) + day - 1;
  }

  fromJulianDay(jdn: number): BsDateStruct {
    const year = findYear(jdn, div(jdn - 347998, 365.2468) + 1, startOfYear);
    let day = jdn - startOfYear(year) + 1;
    let month = 1;
    for (const length of monthLengths(year)) {
      if (day <= length) break;
      day -= length;
      month++;
    }
    return { year, month, day };
  }

  protected override getSameMonth(month: number, fromYear: number, toYear: number): number {
    if (isLeap(fromYear) === isLeap(toYear)) return month;
    if (isLeap(fromYear)) return month > 6 ? month - 1 : month;
    return month >= 6 ? month + 1 : month;
  }
}
