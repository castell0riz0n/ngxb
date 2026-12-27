import { inject } from '@angular/core';
import { ɵinjectLocale, ɵinjectBsConfig } from '@whiteink/ngxb';
import { BsDateAdapter } from './adapters/date-adapters';
import { BsCalendarGregorian } from './calendars/gregorian';
import { resolveCalendar } from './calendars/calendar';
import { withNumerals } from './i18n';
import { BsDateParserFormatter } from './parser-formatter';

export interface ɵDateText {
  /** The number of the day, or `null` when there is none. */
  toDay: (value: unknown) => number | null;
  /** As an input for dates would write it, or nothing when it is no date. */
  write: (value: unknown) => string;
  /** Such as `2026-12-26`, for other programs. */
  toIso: (value: unknown) => string;
}

/** Reads and writes dates as the settings say. Call in an injection context. */
export function ɵinjectDateText(): ɵDateText {
  const adapter = inject<BsDateAdapter<unknown>>(BsDateAdapter);
  const formatter = inject(BsDateParserFormatter);
  const appLocale = ɵinjectLocale();
  const { calendar, locale, numerals, format } = ɵinjectBsConfig().datepicker ?? {};
  const ctx = {
    calendar: resolveCalendar(calendar ?? BsCalendarGregorian),
    locale: withNumerals(locale ?? appLocale, numerals),
  };
  const toDay = (value: unknown) => adapter.fromModel(value ?? null);
  const iso = { calendar: resolveCalendar(BsCalendarGregorian), locale: 'en' };
  return {
    toDay,
    toIso: (value) => {
      const day = toDay(value);
      if (day === null) return '';
      return formatter.format(iso.calendar.fromJulianDay(day), 'YYYY-MM-DD', iso);
    },
    write: (value) => {
      const day = toDay(value);
      if (day === null) return '';
      return formatter.format(ctx.calendar.fromJulianDay(day), format ?? 'YYYY/MM/DD', ctx);
    },
  };
}
