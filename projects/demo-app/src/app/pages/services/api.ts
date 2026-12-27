import type { ApiTable } from '../../shared/api-tables';

const table = (title: string, rows: string[][], text?: string): ApiTable => ({
  title,
  ...(text && { text }),
  columns: ['Name', 'Type', 'Meaning'],
  codeColumns: 2,
  rows,
});

export const API: ApiTable[] = [
  table(
    'BsStorageService',
    [
      ['get', '(key, fallback?) => T', 'The fallback also when its time is over or it is broken.'],
      ['set', '(key, value, { ttlMs }?) => boolean', 'false when the browser refuses.'],
      ['has, remove', '(key) => boolean, (key) => void', ''],
      ['clear', '(prefix?) => void', 'Only what this service kept. The rest stays.'],
      ['watch', '(key, fallback) => Signal<T>', 'Follows changes, also those of other tabs.'],
      ['session', 'BsStorageArea', 'The same methods, for this tab and only until it is closed.'],
    ],
    'Where the browser has no storage or refuses it, values are kept in memory.',
  ),
  table('BsThemeService', [
    [
      'mode',
      "WritableSignal<'light' | 'dark' | 'auto'>",
      'What people chose. Set it to change it.',
    ],
    ['current', "Signal<'light' | 'dark'>", 'What that comes to.'],
  ]),
  table('BsClipboardService', [
    ['writeText', '(text, { resetAfterMs }?) => Promise<{ ok, error? }>', 'Never fails.'],
    ['readText', '() => Promise<{ ok, text, error? }>', 'The browser may ask people first.'],
    [
      'isCopied',
      'Signal<boolean>',
      'True for resetAfterMs after a text was copied, 2000 by default.',
    ],
    ['lastCopied', 'Signal<string | null>', ''],
    ['isSupported', 'Signal<boolean>', 'Also true if there is only the older way.'],
  ]),
  table(
    'BsBreakpointService',
    [
      ['currentBreakpoint', "Signal<'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl'>", ''],
      ['up.sm to up["2xl"]', 'Signal<boolean>', 'Whether it is at least so wide.'],
      ['isMobile, isTablet, isDesktop', 'Signal<boolean>', 'Below md, below lg, and from lg on.'],
      ['viewportSize', 'Signal<{ width, height }>', 'Without the scrollbar.'],
      ['scrollPosition', 'Signal<{ x, y }>', 'Of the page.'],
      ['prefersReducedMotion', 'Signal<boolean>', ''],
      ['prefersColorScheme', "Signal<'light' | 'dark'>", ''],
      ['matches', '(query) => Signal<boolean>', 'Any media query.'],
    ],
    'On a server, everything is as on a phone, and the page changes once it is alive.',
  ),
  table('BsNetworkService', [
    [
      'isOnline',
      'Signal<boolean>',
      'Whether there is a network at all, not whether your server answers.',
    ],
    [
      'effectiveType, downlink, rtt',
      'Signal<string | null>, Signal<number | null>',
      'Only in Chrome and Edge. Mbit/s and milliseconds.',
    ],
    ['saveData', 'Signal<boolean | null>', 'Whether people asked for less data.'],
  ]),
  table('BsFullscreenService', [
    [
      'enter, toggle',
      '(element?) => Promise<boolean>',
      'false when the browser refuses. Only in answer to a click or a key.',
    ],
    ['exit', '() => Promise<void>', ''],
    ['isFullscreen, isSupported', 'Signal<boolean>', 'An iPhone has it only for videos.'],
    ['activeElement', 'Signal<Element | null>', ''],
  ]),
  table('BsTitleMetaService', [
    [
      'set',
      '({ title, titleTemplate, description, keywords, ogTitle, ogDescription, ogImage, canonical, robots }) => void',
      'What you leave out stays, and null takes it away.',
    ],
    ['setLang', '(lang, dir?) => void', 'Writes lang and dir of the page.'],
  ]),
  table('BsHotkeysService', [
    [
      'register',
      '(hotkey, run, destroyRef?) => () => void',
      'Gives back what ends it. In a constructor or an initializer, it also ends with the component.',
    ],
    [
      'hotkey.keys',
      'string',
      'Such as Control+K, mod+k for the key of the system, esc, or g i for two keys in turn.',
    ],
    ['hotkey.description, hotkey.group', 'string', 'For a list of the shortcuts.'],
    ['hotkey.allowInInputs', 'boolean', 'Also while someone writes in a field. Default false.'],
    ['hotkey.preventDefault', 'boolean', 'Default true.'],
    ['hotkey.within', 'Element | ElementRef', 'Only while the focus is in it.'],
    [
      'shortcuts, getRegisteredShortcuts()',
      'Signal<BsRegisteredHotkey[]>',
      'With a label for a kbd.',
    ],
  ]),
  table('BsScrollService', [
    ['scrollToTop', '(behavior?, container?) => void', ''],
    [
      'scrollToElement',
      '(target, { offset, behavior, container }?) => boolean',
      'target is an element or a selector. false when there is none.',
    ],
    ['lock, unlock', '(key?) => void', 'Each lock needs its unlock. Open dialogs count as well.'],
    ['isLocked', 'Signal<boolean>', ''],
  ]),
  table('BsIdleService', [
    ['start', '({ timeoutMs, syncTabs }?) => void', 'Five minutes by default.'],
    ['stop, reset', '() => void', 'reset is as if someone had just done something.'],
    ['isIdle, isRunning', 'Signal<boolean>', ''],
    ['lastActiveAt', 'Signal<Date>', ''],
    ['idleDurationMs', 'Signal<number>', '0 until isIdle, and then new each second.'],
  ]),
  table('BsPageVisibilityService', [
    ['isVisible, state', 'Signal<boolean>, Signal<DocumentVisibilityState>', ''],
    ['lastHiddenAt, lastVisibleAt', 'Signal<Date | null>', 'null until it happens.'],
    ['hiddenDurationMs', 'Signal<number>', 'How long people were away the last time.'],
  ]),
  table('BsDownloadService', [
    [
      'downloadCsv',
      '(rows, filename, { headers, delimiter, bom }?) => void',
      'Rows are objects or lists. Excel expects a ; where numbers have a comma.',
    ],
    ['downloadJson', '(data, filename, pretty = true) => void', ''],
    ['downloadText', '(content, filename, mimeType?) => void', ''],
    ['downloadBlob', '(blob, filename) => void', ''],
    [
      'downloadUrl',
      '(url, filename?) => void',
      'From another origin, the browser may open it instead.',
    ],
  ]),
  table('BsPrintService', [
    [
      'print',
      '(content, { title, dir, styles }?) => Promise<void>',
      'An element, a template or HTML. Scripts in the HTML do not run.',
    ],
  ]),
  table('BsNumberFormatService', [
    [
      'formatNumber, formatPercent, formatCompact',
      '(value, options?) => string',
      'The options are those of Intl.NumberFormat, with locale and numerals. Nothing gives an empty text.',
    ],
    ['formatCurrency', "(value, 'EUR', options?) => string", ''],
    [
      'formatBytes',
      '(bytes, { base, digits, locale, numerals }?) => string',
      'A kilobyte has 1024 bytes, or with base 1000.',
    ],
    ['convertDigits', "(text, 'latn' | 'arab' | 'arabext') => string", 'Only the digits change.'],
  ]),
  table('BsLoggerService', [
    ['debug, info, warn, error', '(message, ...data) => void', ''],
    ['scope', '(name) => BsLogger', 'With a name before its messages.'],
    ['level', "WritableSignal<BsLogLevel | 'off'>", 'The least that is logged.'],
    ['addSink', '(sink) => () => void', 'Gives back what takes it away.'],
    ['bsConsoleSink', 'BsLogSink', 'The one that is there by default.'],
  ]),
  table('BsBroadcastService', [
    [
      'send',
      '(channel, payload) => void',
      'To the other tabs of the same origin. The payload is data, without functions.',
    ],
    ['on', '(channel) => Observable<T>', ''],
    ['toSignal', '(channel, initialValue) => Signal<T>', 'The last message.'],
  ]),
  table(
    'BsEventBusService',
    [
      ['emit', '(key, payload) => void', ''],
      [
        'on, once',
        '(key, destroyRef?) => Observable<T>',
        'Ends with the component. Only what comes from now on.',
      ],
    ],
    "Name your events with declare module '@whiteink/ngxb/services' { interface BsEventMap { 'cart.added': { id: string } } }.",
  ),
  table('provideBsConfig({ services })', [
    ['storagePrefix', 'string', "Before every key. Default 'ngxb:'."],
    ['titleTemplate', 'string', "Such as '{title} | MyApp'."],
    [
      'logLevel',
      "BsLogLevel | 'off'",
      "Default 'debug' while you develop, and 'warn' in production.",
    ],
    ['logSinks', 'BsLogSink[]', 'Where logs go. Default is the console.'],
  ]),
];
