import { inject, LOCALE_ID } from '@angular/core';
import { ɵinjectBsConfig } from '../config/config';

/** The language of numbers and dates where nothing nearer says one. Call in an injection context. */
export const ɵinjectLocale = (): string => ɵinjectBsConfig().locale ?? inject(LOCALE_ID);

export type BsNumerals = 'latn' | 'arab' | 'arabext';

/** The same locale, writing numbers with the given digits. */
export function ɵwithNumerals(locale: string, numerals: BsNumerals | undefined): string {
  return numerals ? new Intl.Locale(locale, { numberingSystem: numerals }).toString() : locale;
}

// Creating an Intl formatter is slow, and a list on screen needs many alike.
const formats = new Map<string, Intl.NumberFormat>();

export function ɵnumberFormat(
  locale: string,
  options: Intl.NumberFormatOptions = {},
): Intl.NumberFormat {
  const key = `${locale}|${JSON.stringify(options)}`;
  let format = formats.get(key);
  if (!format) formats.set(key, (format = new Intl.NumberFormat(locale, options)));
  return format;
}
