import { BsCalendar, BsDateStruct, gregorianToJulianDay, julianDayToGregorian } from './calendar';

export class BsCalendarGregorian extends BsCalendar {
  readonly id = 'gregorian';
  readonly defaultDir = 'ltr';
  override readonly intlId = 'gregory';

  getMonths(): number {
    return 12;
  }

  getDaysInMonth(year: number, month: number): number {
    return gregorianToJulianDay(year, month + 1, 1) - gregorianToJulianDay(year, month, 1);
  }

  toJulianDay({ year, month, day }: BsDateStruct): number {
    return gregorianToJulianDay(year, month, day);
  }

  fromJulianDay(jdn: number): BsDateStruct {
    return julianDayToGregorian(jdn);
  }
}
