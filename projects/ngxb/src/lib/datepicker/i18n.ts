import { Injectable, Service } from '@angular/core';
import { BsCalendar, BsDateStruct, julianDayToUtcDate } from './calendars/calendar';

export interface BsI18nContext {
  calendar: BsCalendar;
  locale: string;
}

export type BsNumerals = 'latn' | 'arab' | 'arabext';

/** Names and digits shown by the datepicker. The default takes them from the browser's `Intl`. */
@Service({ factory: () => new BsDatepickerI18nIntl() })
export abstract class BsDatepickerI18n {
  /** `weekday` is 1 for Monday to 7 for Sunday. */
  abstract getWeekdayLabel(
    weekday: number,
    width: 'short' | 'narrow' | 'long',
    ctx: BsI18nContext,
  ): string;
  abstract getMonthShortName(month: number, year: number, ctx: BsI18nContext): string;
  abstract getMonthFullName(month: number, year: number, ctx: BsI18nContext): string;
  abstract getDayNumerals(date: BsDateStruct, ctx: BsI18nContext): string;
  abstract getYearNumerals(year: number, ctx: BsI18nContext): string;
}

@Injectable()
export class BsDatepickerI18nIntl extends BsDatepickerI18n {
  getWeekdayLabel(
    weekday: number,
    width: 'short' | 'narrow' | 'long',
    { locale }: BsI18nContext,
  ): string {
    return dateFormat(locale, { weekday: width }).format(julianDayToUtcDate(MONDAY + weekday - 1));
  }

  getMonthShortName(month: number, year: number, ctx: BsI18nContext): string {
    return this.getMonthName(month, year, ctx, 'short');
  }

  getMonthFullName(month: number, year: number, ctx: BsI18nContext): string {
    return this.getMonthName(month, year, ctx, 'long');
  }

  getDayNumerals(date: BsDateStruct, { locale }: BsI18nContext): string {
    return formatNumber(date.day, locale);
  }

  getYearNumerals(year: number, { locale }: BsI18nContext): string {
    return formatNumber(year, locale);
  }

  private getMonthName(
    month: number,
    year: number,
    { calendar, locale }: BsI18nContext,
    width: 'short' | 'long',
  ): string {
    if (!calendar.intlId) return formatNumber(month, locale);
    // Day 15 stays inside the month even when a Hijri offset moves it by two days.
    const middle = julianDayToUtcDate(calendar.toJulianDay({ year, month, day: 15 }));
    return dateFormat(locale, { month: width, calendar: calendar.intlId }).format(middle);
  }
}

/** Any Monday, as a Julian Day Number. */
const MONDAY = 2440592;

// Creating an Intl formatter is slow, and one month on screen needs dozens.
const dateFormats = new Map<string, Intl.DateTimeFormat>();
const numberFormats = new Map<string, Intl.NumberFormat>();

function dateFormat(locale: string, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = `${locale}|${options.weekday}|${options.month}|${options.calendar}`;
  let format = dateFormats.get(key);
  if (!format) {
    format = new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' });
    dateFormats.set(key, format);
  }
  return format;
}

/** The number in the locale's digits, with leading zeros up to `minimumDigits`. */
export function formatNumber(value: number, locale: string, minimumDigits = 1): string {
  const key = `${locale}|${minimumDigits}`;
  let format = numberFormats.get(key);
  if (!format) {
    format = new Intl.NumberFormat(locale, {
      useGrouping: false,
      minimumIntegerDigits: minimumDigits,
    });
    numberFormats.set(key, format);
  }
  return format.format(value);
}

/** The same locale, writing numbers with the given digits. */
export function withNumerals(locale: string, numerals: BsNumerals | undefined): string {
  return numerals ? new Intl.Locale(locale, { numberingSystem: numerals }).toString() : locale;
}
