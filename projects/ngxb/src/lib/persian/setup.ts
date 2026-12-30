import type { EnvironmentProviders } from '@angular/core';
import { BsConfig, provideBsConfig, ɵmergeBsConfig } from '@whiteink/ngxb';
import { BsCalendarJalali } from '@whiteink/ngxb/datepicker';
import { persianTexts } from './labels';

/**
 * Settings in Persian: from right to left, the locale `fa`, the Jalali calendar, and the texts of all
 * components, with your own settings over them. For `provideBsScopedConfig`, where only a part of the
 * app is in Persian. The locale also writes the numbers in the texts: `fa-u-nu-latn` has 0 to 9.
 */
export function bsPersianConfig(config: BsConfig = {}): BsConfig {
  const { locale = 'fa' } = config;
  // The scheduler takes the calendar of the datepicker, and the timeline has its own.
  const calendar = BsCalendarJalali;
  const setup = { direction: 'rtl', locale, datepicker: { calendar }, timeline: { calendar } };
  return ɵmergeBsConfig(ɵmergeBsConfig(persianTexts(locale), setup), config);
}

/** Sets up an app in Persian, in place of `provideBsConfig`. Takes the same settings. */
export const providePersian = (config?: BsConfig): EnvironmentProviders =>
  provideBsConfig(bsPersianConfig(config));
