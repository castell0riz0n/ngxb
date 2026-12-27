import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'What it reads',
    text: 'What is no date throws a RangeError. Ask isValid() before.',
    columns: ['Input', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['Date', ''],
      ['number', 'Milliseconds since 1970, as with Date.'],
      ['{ unix: number }', 'Seconds since 1970.'],
      ["'2026-12-27T05:24:00Z', '2026-12-27T07:24:00+02:00'", 'A moment.'],
      [
        "'2026-12-27', '2026/12/27 07:24'",
        'What clocks show in the time zone that counts. Digits may be Persian or Arabic, but the date is Gregorian.',
      ],
      [
        '{ year, month, day, hour, minute, second, millisecond, calendar }',
        'The same as parts, in any calendar. The time and the calendar can be left out.',
      ],
    ],
  },
  {
    title: 'BsDateTimeService',
    text: 'timeZone is that of the settings, or else where the browser is. useUtc: true is the same as UTC.',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      ['toUtc, toUtcIso', '(input) => Date, string', 'What has no zone is read in UTC.'],
      [
        'toLocal, toLocalIso',
        '(input, timeZone?) => Date, string',
        'What has no zone is read here, or in timeZone. The text has the offset.',
      ],
      [
        'fromUtcToTimezone',
        '(input, timeZone, calendar?) => BsDateTimeParts',
        'What the calendar and the clocks show there.',
      ],
      ['fromTimezoneToUtc', '(wallClock, timeZone) => Date', 'And back.'],
      [
        'convertCalendar',
        '(input, calendar, { timeZone, useUtc }?) => BsCalendarDate',
        'Year, month and day in another calendar.',
      ],
      [
        'format',
        '(input, { calendar, locale, timeZone, useUtc, ...options }?) => string',
        'The options are those of Intl.DateTimeFormat. Without any, it writes a date and a time.',
      ],
      [
        'formatRelative',
        '(input, baseDate?, locale?, options?) => string',
        "Such as 2 hours ago. With { numeric: 'auto' } also yesterday.",
      ],
      [
        'add',
        '(input, amount, unit, { calendar, timeZone }?) => Date',
        'From day on, clocks show the same time after it. Hours and less are exact.',
      ],
      ['startOfDay, endOfDay', '(input, options?) => Date', 'The first and the last moment.'],
      ['isSameDay', '(a, b, options?) => boolean', ''],
      ['isValid', '(input) => boolean', ''],
      ['now', 'Signal<Date>', 'New each minute, and when people come back to the page.'],
      ['getTimeZoneOffsetMinutes', '(date, timeZone?) => number', '210 in Tehran.'],
      ['getBrowserTimeZone', '() => string', ''],
      ['listSupportedTimeZones', '() => string[]', ''],
    ],
  },
  {
    title: 'Calendars',
    text: 'Everywhere, a calendar of the datepicker can stand in place of a name.',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ["'gregorian', 'gregory'", ''],
      ["'persian', 'jalali'", ''],
      ["'islamic-civil', 'islamic', 'hijri'", 'The one with fixed rules.'],
      ["'islamic-umalqura'", 'The one of Saudi Arabia, from 1300 to 1600.'],
      ["'hebrew'", 'Month 1 is Tishri.'],
    ],
  },
  {
    title: 'provideBsConfig({ datetime })',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      [
        'timeZone',
        'string',
        'For the whole app. Set it if a server draws your pages, since its clocks may be elsewhere.',
      ],
      ['calendar', 'BsCalendarName | BsCalendar', 'Default is what people with the locale use.'],
    ],
  },
];
