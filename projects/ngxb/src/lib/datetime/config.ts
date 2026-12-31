import type { BsDateTimeCalendar } from './calendars';

export interface BsDateTimeConfig {
  /** Where clocks count, such as `'Asia/Tehran'`. Default is where the browser is, or the server. */
  timeZone?: string;
  /** What dates are written in. Default is what people with the locale use. */
  calendar?: BsDateTimeCalendar;
  /** Which days of the week are off, with 1 = Monday. Default is what is usual with the calendar. */
  weekendDays?: readonly number[];
  /**
   * Other days off, as Gregorian dates such as `'2026-12-25'`, or a function that knows them. For
   * business days.
   */
  holidays?: readonly string[] | ((day: string) => boolean);
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    datetime?: BsDateTimeConfig;
  }
}
