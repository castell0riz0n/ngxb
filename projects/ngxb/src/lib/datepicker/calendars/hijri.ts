import type { BsDirection } from '@whiteink/ngxb';
import { BsCalendar, BsDateStruct, div, findYear } from './calendar';

const startOfYear = (year: number) => 1948440 + 354 * (year - 1) + div(3 + 11 * year, 30);
const daysBeforeMonth = (month: number) => Math.ceil(29.5 * (month - 1));

/**
 * The tabular (civil) Islamic calendar. It can differ by a day from calendars based on sighting
 * the moon or on Umm al-Qura; the offset corrects for that. With `1`, the Hijri date reads one
 * day later for the same real day.
 */
export class BsCalendarHijri extends BsCalendar {
  readonly id: string = 'hijri';
  readonly defaultDir: BsDirection = 'rtl';
  override readonly intlId: string | null = 'islamic-civil';

  constructor(private readonly offset: -2 | -1 | 0 | 1 | 2 = 0) {
    super();
    if (![-2, -1, 0, 1, 2].includes(offset)) {
      throw new RangeError(`BsCalendarHijri: the offset must be from -2 to 2, not ${offset}.`);
    }
  }

  override getFirstDayOfWeek(): number {
    return 6;
  }

  getMonths(): number {
    return 12;
  }

  getDaysInMonth(year: number, month: number): number {
    const end =
      month === 12 ? startOfYear(year + 1) - startOfYear(year) : daysBeforeMonth(month + 1);
    return end - daysBeforeMonth(month);
  }

  toJulianDay({ year, month, day }: BsDateStruct): number {
    return startOfYear(year) + daysBeforeMonth(month) + day - 1 - this.offset;
  }

  fromJulianDay(jdn: number): BsDateStruct {
    const shifted = jdn + this.offset;
    const year = findYear(shifted, div(shifted - 1948440, 354.3667) + 1, startOfYear);
    const index = shifted - startOfYear(year);
    const month = Math.min(12, div(index, 29.5) + 1);
    return { year, month, day: index - daysBeforeMonth(month) + 1 };
  }
}
