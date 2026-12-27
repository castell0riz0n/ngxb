import type { BsDateTimeCalendar } from './calendars';

export interface BsDateTimeConfig {
  /** Where clocks count, such as `'Asia/Tehran'`. Default is where the browser is, or the server. */
  timeZone?: string;
  /** What dates are written in. Default is what people with the locale use. */
  calendar?: BsDateTimeCalendar;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    datetime?: BsDateTimeConfig;
  }
}
