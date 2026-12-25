import type { BsDirection } from '@whiteink/ngxb';
import { BsCalendar, BsDateStruct, gregorianToJulianDay, julianDayToGregorian } from './calendar';

export class BsCalendarGregorian extends BsCalendar {
  readonly id: string = 'gregorian';
  readonly defaultDir: BsDirection = 'ltr';
  override readonly intlId: string | null = 'gregory';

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
