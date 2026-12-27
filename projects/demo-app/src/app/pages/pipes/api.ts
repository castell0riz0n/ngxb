import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'Pipes',
    text: "All are pure: they run again when what they get changes. The locale is that of the app, from provideBsConfig({ locale: 'fa' }) or LOCALE_ID.",
    columns: ['Name', 'After the value', 'Class', 'Meaning'],
    codeColumns: 3,
    rows: [
      [
        'bsDateTime',
        '{ calendar, locale, timeZone, useUtc, dateStyle, … }',
        'BsDateTimePipe',
        'A date and a time, in any calendar and zone. The options are those of BsDateTimeService.format().',
      ],
      [
        'bsWeek',
        '{ calendar, firstDayOfWeek, locale, minimalDays, timeZone, useUtc }',
        'BsWeekPipe',
        'The number of the week: the ISO week, or as the calendar counts. For the United States, { firstDayOfWeek: 7 }.',
      ],
      [
        'bsTimeAgo',
        'now, { locale, numeric, style }',
        'BsTimeAgoPipe',
        '5 minutes ago. Give it the now of BsDateTimeService, so that it goes on.',
      ],
      [
        'bsDuration',
        "'short' | 'long' | 'HH:mm:ss', { unit, units, locale }",
        'BsDurationPipe',
        "1h 24m, 1 hour 24 minutes, or 01:24:05. The number is in milliseconds, or with unit: 's' in seconds.",
      ],
      [
        'bsNumber',
        '{ locale, numerals, notation, … }',
        'BsNumberFormatPipe',
        'The options are those of Intl.NumberFormat.',
      ],
      ['bsCurrency', "'EUR', options", 'BsCurrencyPipe', ''],
      ['bsFileSize', '{ base, digits, locale, numerals }', 'BsFileSizePipe', '1.5 kB.'],
      ['bsDigits', "'latn' | 'arab' | 'arabext'", 'BsDigitsPipe', 'Only the digits change.'],
      [
        'bsTruncate',
        "length = 100, { by: 'character' | 'word', ellipsis }",
        'BsTruncatePipe',
        'The beginning of a text.',
      ],
      [
        'bsHighlight',
        'query',
        'BsHighlightPipe',
        'HTML for [innerHTML], with a mark around what was found. The rest is escaped.',
      ],
      ['bsInitials', '', 'BsInitialsPipe', 'Of the first and the last name.'],
      [
        'bsMask',
        "'(000) 000-0000'",
        'BsMaskPipe',
        '0 is a digit, A a letter, * either, and \\ takes the next sign as it is.',
      ],
      [
        'bsJoin',
        "separator = ', ' | 'and' | 'or', property?",
        'BsJoinPipe',
        'Leaves out what is empty. The property is a name or a function.',
      ],
      [
        'bsPlural',
        "{ '=0', zero, one, two, few, many, other }, { locale, type }",
        'BsPluralPipe',
        "# is the number. type: 'ordinal' is for 1st, 2nd and 3rd.",
      ],
      [
        'bsSafeHtml',
        '',
        'BsSafeHtmlPipe',
        'Dangerous: Angular no longer checks this HTML. Never for what people typed.',
      ],
    ],
  },
];
