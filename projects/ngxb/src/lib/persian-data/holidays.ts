import { ɵDAY } from '@whiteink/ngxb';
import { BsCalendarGregorian, BsCalendarJalali } from '@whiteink/ngxb/datepicker';

export interface BsIranSolarHoliday {
  /** In the Jalali calendar, 1 = Farvardin. */
  month: number;
  day: number;
  name: string;
}

/**
 * The holidays of Iran that have the same day in every Jalali year. The last one, 30 Esfand, is only
 * there in leap years. Those that follow the moon are not here: they are fixed late, and calendars
 * disagree about them by a day. As of the calendar for 1405, and 30 Esfand by the law of 1359, which
 * names 29 Esfand to 4 Farvardin. The state can add days, so an app for wages or law takes them from
 * a source of its own.
 */
export const BS_IRAN_SOLAR_HOLIDAYS: readonly BsIranSolarHoliday[] = [
  { month: 1, day: 1, name: 'آغاز نوروز' },
  { month: 1, day: 2, name: 'عید نوروز' },
  { month: 1, day: 3, name: 'عید نوروز' },
  { month: 1, day: 4, name: 'عید نوروز' },
  { month: 1, day: 12, name: 'روز جمهوری اسلامی ایران' },
  { month: 1, day: 13, name: 'روز طبیعت' },
  { month: 3, day: 14, name: 'رحلت امام خمینی' },
  { month: 3, day: 15, name: 'قیام ۱۵ خرداد' },
  { month: 11, day: 22, name: 'پیروزی انقلاب اسلامی ایران' },
  { month: 12, day: 29, name: 'روز ملی شدن صنعت نفت ایران' },
  { month: 12, day: 30, name: 'آخرین روز سال' },
];

const EPOCH = new BsCalendarGregorian().toJulianDay({ year: 1970, month: 1, day: 1 });

/**
 * The days of `BS_IRAN_SOLAR_HOLIDAYS` in a Jalali year, in the same order, as Gregorian dates such
 * as `'2026-03-21'`. There is one more in a leap year. `datetime.holidays` in the settings takes them.
 */
export function bsIranSolarHolidayDates(jalaliYear: number): string[] {
  const jalali = new BsCalendarJalali();
  return BS_IRAN_SOLAR_HOLIDAYS.filter(
    ({ month, day }) => day <= jalali.getDaysInMonth(jalaliYear, month),
  ).map(({ month, day }) => {
    const days = jalali.toJulianDay({ year: jalaliYear, month, day }) - EPOCH;
    return new Date(days * ɵDAY).toISOString().slice(0, 10);
  });
}
