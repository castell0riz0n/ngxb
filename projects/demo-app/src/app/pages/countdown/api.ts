import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'bs-countdown',
    text: 'Give it a duration or until, not both. Another duration, moment or threshold begins it anew. As #c="bsCountdown", it has start(), pause(), resume(), reset(), stop(), clearPersisted() and the signals status(), remainingMs(), progress(), level() and formatted(). Give it an aria-label.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      [
        'duration',
        'number | { days, hours, minutes, seconds, milliseconds }',
        '',
        'How long it is. A number is in milliseconds.',
      ],
      [
        'until',
        'Date | number | { unix: number } | string',
        '',
        'The moment at which it ends. A number is in milliseconds, and unix in seconds. A text is ISO 8601, or 2026/12/31 23:59:59.',
      ],
      [
        'timezone',
        'string',
        'that of the browser',
        'Where the clock on the wall is, for texts without Z or an offset: such as Asia/Tehran. A time that is left out in spring is an hour later, and one that comes twice in autumn is the first.',
      ],
      [
        'parse',
        '(text, timezone) => Date | number | string | null',
        '',
        'Reads texts in another format. It can give one that the library reads.',
      ],
      [
        'serverTimeOffsetMs',
        'number',
        '0',
        'How far the clock of the server is ahead of the one here. Only for until.',
      ],
      ['autoStart', 'boolean', 'true', 'Whether it starts by itself, unless one was kept.'],
      ['interval', 'number', '1000', 'Time between two ticks, in milliseconds.'],
      [
        'thresholds',
        "(number | '25%' | { at, level })[] | { warning, danger }",
        '',
        'What is left, in milliseconds or as a part. Without a level, the last of several is danger, and the others are warning.',
      ],
      [
        'persistKey',
        'string',
        '',
        'Keeps it in the browser under this name. What is kept wins over the duration when the page is loaded again.',
      ],
      [
        'storage',
        "'local' | 'session' | { getItem, setItem, removeItem }",
        "'local'",
        'Where it is kept.',
      ],
      [
        'clearOnFinish',
        'boolean',
        'false',
        'Whether it is no longer kept once it is over. The next page then begins anew.',
      ],
      ['timer', 'BsCountdownTimer', '', 'Shows a countdown of the BsCountdownService.'],
      ['layout', "'inline' | 'cards' | 'bar' | 'ring'", "'inline'", ''],
      [
        'format',
        'string',
        "'auto'",
        'auto, compact as in 2d 4h 15m, or tokens: DD, HH, mm, ss and S, SS, SSS for parts of a second. The largest unit takes what is above it. [text] stays as it is.',
      ],
      ['locale', 'string', 'LOCALE_ID', 'For the digits and the names of the units.'],
      ['numerals', "'latn' | 'arab' | 'arabext'", 'those of the locale', ''],
      ['ringSize', 'number', '96', 'In pixels.'],
      ['itemClass, labelClass', 'string', '', 'For the box of each unit, and for its name.'],
      ['appearance', 'BsAppearance', "'default'", 'elevated, minimal or unstyled.'],
      ['announce', 'boolean', 'true', 'Whether screen readers hear of thresholds and of the end.'],
      [
        '(started), (paused), (resumed), (resetDone), (stopped), (tick)',
        'BsCountdownSnapshot',
        '',
        'What happened, and how it is now.',
      ],
      [
        '(thresholdReached)',
        '{ threshold, snapshot }',
        '',
        'Once for each threshold, also over several pages.',
      ],
      [
        '(finished)',
        '{ snapshot, expiredWhileOffline }',
        '',
        'Once. expiredWhileOffline when it ended while there was no page.',
      ],
    ],
  },
  {
    title: 'ng-template[bsCountdownContent]',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      ['days, hours, minutes, seconds, milliseconds', 'number', 'What is left.'],
      ['formatted', 'string', 'The text that would be there without the template.'],
      ['status', "'idle' | 'running' | 'paused' | 'completed'", ''],
      [
        'progress, remainingMs',
        'number',
        'How much of it is over, from 0 to 100, and what is left.',
      ],
      [
        'level, activeThreshold',
        "'normal' | 'warning' | 'danger', { at, level } | null",
        'The threshold that was reached last.',
      ],
    ],
  },
  {
    title: 'BsCountdownService',
    text: 'The options of create() are the inputs above from duration to clearOnFinish. Its autoStart is false. In two tabs, each has its own countdown, and both say when it is finished.',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      [
        'create',
        '(id, options) => BsCountdownTimer',
        'Makes one, or gives the one that already has this name.',
      ],
      ['get', '(id) => BsCountdownTimer | undefined', ''],
      [
        'start, pause, resume, reset, stop',
        '(id) => void',
        'reset goes back to the beginning, and one that runs goes on from there. stop ends it.',
      ],
      ['getSnapshot', '(id) => BsCountdownSnapshot | null', 'How it is now.'],
      ['remove', '(id) => void', 'Forgets it, but not what is kept in the browser.'],
    ],
  },
  {
    title: 'BsCountdownTimer',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      [
        'status, remainingMs, durationMs, progress, parts, level, activeThreshold',
        'Signal',
        'As of the last tick.',
      ],
      ['events', 'Observable<BsCountdownEvent>', 'Everything that happens to it, with its type.'],
      [
        'start, pause, resume, reset, stop, snapshot, clearPersisted, setServerTimeOffset, configure',
        'method',
        '',
      ],
    ],
  },
  {
    title: 'provideBsConfig({ countdown })',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      [
        'layout, format, locale, numerals, interval, timezone, parse, storage, itemClass, labelClass',
        'as above',
        'For all countdowns.',
      ],
      ['labels', '{ left: (time) => string, finished: string }', 'What screen readers hear.'],
    ],
  },
  {
    title: 'CSS variables',
    columns: ['Name', 'Default', 'Meaning'],
    codeColumns: 2,
    rows: [
      ['--ngxb-countdown-color', 'var(--bs-theme-fg-emphasis)', 'Of the text after a threshold.'],
      ['--ngxb-countdown-gap', '0.5rem', 'Between the boxes, and above the bar.'],
      [
        '--ngxb-countdown-card-bg, --ngxb-countdown-card-border-color',
        'var(--bs-bg-1), var(--bs-border-color)',
        '',
      ],
      [
        '--ngxb-countdown-card-radius, --ngxb-countdown-card-padding',
        'var(--bs-radius-5), 0.75rem 0.5rem',
        '',
      ],
      ['--ngxb-countdown-number-size', '1.75rem', ''],
      ['--ngxb-countdown-label-color', 'var(--bs-fg-2)', ''],
    ],
  },
];
