import type { Locale } from '../core/labels';

/** The four calendars, each in a language that is used with it, and how `Intl` calls them. */
export const SHEETS: { id: string; name: string; locale: Locale; intl: string }[] = [
  { id: 'gregorian', name: 'Gregorian', locale: 'en', intl: 'en-GB-u-ca-gregory' },
  { id: 'jalali', name: 'Jalali', locale: 'fa', intl: 'fa-u-ca-persian-nu-arabext' },
  { id: 'hijri', name: 'Hijri', locale: 'ar', intl: 'ar-u-ca-islamic-civil-nu-arab' },
  { id: 'hebrew', name: 'Hebrew', locale: 'he', intl: 'he-u-ca-hebrew' },
];

/** What a tear-off calendar prints for a day such as '2026-12-25'. */
export function printed(iso: string, intl: string): { month: string; day: string; name: string } {
  const date = new Date(`${iso}T12:00Z`);
  const format = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(intl, { ...options, timeZone: 'UTC' });
  // Only the parts that count: some languages add the era to the year.
  const part = (options: Intl.DateTimeFormatOptions, type: string) =>
    format(options)
      .formatToParts(date)
      .find((found) => found.type === type)!.value;
  const all = { year: 'numeric', month: 'long', day: 'numeric' } as const;
  return {
    month: `${part(all, 'month')} ${part(all, 'year')}`,
    day: part(all, 'day'),
    name: part({ weekday: 'long' }, 'weekday'),
  };
}
