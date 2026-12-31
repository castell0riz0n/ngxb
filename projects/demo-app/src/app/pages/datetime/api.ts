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
      [
        'diff',
        '(from, to, unit, { calendar, timeZone }?) => number',
        'Whole units from one to the other, and less than 0 if that is back. With year, an age.',
      ],
      [
        'startOf, endOf',
        '(input, unit, { calendar, firstDayOfWeek, timeZone }?) => Date',
        'The first and the last moment of the year, quarter, month, week or day.',
      ],
      ['startOfDay, endOfDay', '(input, options?) => Date', 'The first and the last moment.'],
      ['isSameDay, isToday', '(a, b, options?), (input, options?) => boolean', ''],
      ['isValid', '(input) => boolean', ''],
      ['now', 'Signal<Date>', 'New each minute, and when people come back to the page.'],
      ['getTimeZoneOffsetMinutes', '(date, timeZone?) => number', '210 in Tehran.'],
      ['getBrowserTimeZone', '() => string', ''],
      ['listSupportedTimeZones', '() => string[]', ''],
    ],
  },
  {
    title: 'BsDateTimeService: weeks, months and years',
    text: 'All take { calendar, timeZone, useUtc }. The calendar is that of the settings, or else the Gregorian one, also where the language uses another.',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      [
        'getWeek',
        '(input, { firstDayOfWeek, minimalDays }?) => { year, week }',
        'The ISO week, or as the calendar counts. For the United States, { firstDayOfWeek: 7 }.',
      ],
      ['getWeeksInYear', '(input, options?) => number', 'Of the year that the week counts in.'],
      ['getWeekday', '(input, options?) => number', '1 is Monday and 7 is Sunday.'],
      [
        'getWeekdayName, getMonthName',
        '(input, { style, locale }?) => string',
        "style is 'long', 'short' or 'narrow'.",
      ],
      [
        'getWeekdayNames, getMonthNames',
        '({ style, locale, firstDayOfWeek }?), ({ style, locale, year }?) => string[]',
        'All of them, for a list or the head of a table.',
      ],
      [
        'isWeekend',
        '(input, { weekendDays }?) => boolean',
        'Saturday and Sunday, or what is usual with the calendar. Countries differ, so weekendDays here or in the settings can say it.',
      ],
      [
        'isBusinessDay',
        '(input, { weekendDays, holidays }?) => boolean',
        'Whether it is neither a weekend nor a holiday.',
      ],
      [
        'addBusinessDays',
        '(input, amount, { weekendDays, holidays }?) => Date',
        'So many business days later, or before with a negative amount, at the same time on the clock.',
      ],
      [
        'businessDaysBetween',
        '(from, to, { weekendDays, holidays }?) => number',
        'How many there are. The first day counts, and the last one does not.',
      ],
      ['getQuarter', '(input, options?) => number', '1 to 4.'],
      ['getDayOfYear', '(input, options?) => number', 'From 1 on.'],
      ['getDaysInMonth, getDaysInYear', '(input, options?) => number', ''],
      ['isLeapYear', '(input, options?) => boolean', 'Also in the other calendars.'],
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
      [
        'weekendDays',
        'number[]',
        'Which days of the week are off, with 1 = Monday. Default is what is usual with the calendar.',
      ],
      [
        'holidays',
        'string[] | ((day: string) => boolean)',
        'Other days off, as Gregorian dates such as 2026-12-25. The library knows none by itself. For Iran, see bsIranSolarHolidayDates.',
      ],
    ],
  },
];
