import { createEnvironmentInjector, EnvironmentInjector } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BsConfig, provideBsConfig, ɵinjectBsConfig } from '@whiteink/ngxb';
import { BsCalendarGregorian, BsCalendarJalali } from '@whiteink/ngxb/datepicker';
import type { BsMarkdownEditorLabels } from '@whiteink/ngxb/markdown';
import '../../../testing/all-settings';
import { ɵFORM_LABELS } from '../form/labels';
import { COLORS, HIGHLIGHTS } from '../rich-editor/labels';
import { persianTexts } from './labels';
import { bsNormalizePersian, bsPersianConfig, providePersian } from './public-api';

/** All sections with labels, and all labels of each. `demo` is of a test of the settings. */
type Section<K extends keyof BsConfig> = NonNullable<BsConfig[K]>;
type Complete = {
  [
    K in Exclude<keyof BsConfig, 'demo'> as 'labels' extends keyof Section<K> ? K : never
  ]-?: Section<K> extends { labels?: infer L } ? { labels: Required<NonNullable<L>> } : never;
} & { markdown: { editor: { labels: BsMarkdownEditorLabels } } };

/** The names of keys and of two languages are not translated. */
const LATIN = /\b(?:Alt\+F10|Control\+Enter|Escape|Tab|Space|Shift|HTML|name@example\.com)\b/g;

function* textsOf(value: unknown, path = ''): Generator<[path: string, text: string]> {
  // A name, a number and the text of a number in one, so that any label can be called with it.
  const any = { valueOf: () => 7, toString: () => '۷' };
  if (typeof value === 'function') yield [path, value(...Array(value.length).fill(any))];
  else if (typeof value === 'string') yield [path, value];
  else for (const [key, one] of Object.entries(value ?? {})) yield* textsOf(one, `${path}.${key}`);
}

describe('Persian texts of the components', () => {
  it('has every label that there is', () => {
    // The compiler checks this one. A label that is new in a component is an error here.
    const all: Complete = persianTexts('fa');
    expect(Object.keys(all).length).toBeGreaterThan(25);
  });

  it('has the texts outside of the labels, too', () => {
    const { toast, menu, menubar, navOverflow, contextMenu } = bsPersianConfig();
    expect(toast?.closeLabel).toBe('بستن');
    expect(menu?.backLabel).toBe('بازگشت');
    expect(menubar?.backLabel).toBe('بازگشت');
    expect(navOverflow?.moreText).toBe('بیشتر');
    expect(contextMenu?.ariaLabel).toBe('منوی زمینه');
  });

  it('has a text for each kind of error', () => {
    // The compiler takes any names here, as apps have errors of their own.
    const kinds = Object.keys(persianTexts('fa').form.labels.errors);
    expect(kinds).toEqual(Object.keys(ɵFORM_LABELS.errors));
  });

  it('has the colours of the editor, only with other names', () => {
    const { colors, highlights } = persianTexts('fa').richEditor;
    const classes = (all: readonly { class: string }[]) => all.map((one) => one.class);
    expect(classes(colors)).toEqual(classes(COLORS));
    expect(classes(highlights)).toEqual(classes(HIGHLIGHTS));
  });

  it('is in Persian, with its letters and half-spaces', () => {
    for (const [path, text] of textsOf(persianTexts('fa'))) {
      if (/\.(?:class|operators\.\w+)$/.test(path)) continue;
      expect(text, path).toBe(bsNormalizePersian(text));
      expect(text.replace(LATIN, ''), path).not.toMatch(/[A-Za-z0-9]|undefined/);
      expect(text, path).toMatch(/\p{Script=Arabic}|HTML/u);
      // Such as «می شود» and «ها» on their own.
      expect(text, path).not.toMatch(/(?:^|\s)(?:ن?می|ها|های)(?:\s|$)|\s{2}|\s[.،؟]/);
    }
  });

  it('writes numbers as the locale does', () => {
    expect(bsPersianConfig().avatar?.labels?.more?.(12)).toBe('۱۲ نفر دیگر');
    expect(bsPersianConfig({ locale: 'fa-u-nu-latn' }).avatar?.labels?.more?.(12)).toBe(
      '12 نفر دیگر',
    );
    // These come as text, and stay as they are.
    expect(bsPersianConfig().pagination?.labels?.page?.('۳')).toBe('صفحهٔ ۳');
  });
});

describe('providePersian', () => {
  afterEach(() => document.documentElement.removeAttribute('dir'));

  const read = (...args: Parameters<typeof providePersian>) => {
    TestBed.configureTestingModule({ providers: [providePersian(...args)] });
    return TestBed.runInInjectionContext(ɵinjectBsConfig);
  };

  it('sets the direction, the language, the calendars and the texts', () => {
    const config = read();
    expect(document.documentElement.dir).toBe('rtl');
    expect(config.locale).toBe('fa');
    expect(config.datepicker?.calendar).toBe(BsCalendarJalali);
    expect(config.timeline?.calendar).toBe(BsCalendarJalali);
    expect(config.datepicker?.labels?.nextMonth).toBe('ماه بعد');
  });

  it('takes the settings of the app, which count more', () => {
    const config = read({
      locale: 'fa-u-nu-latn',
      mobileSheet: { enabled: true },
      datepicker: { calendar: BsCalendarGregorian, labels: { nextMonth: 'ماه آینده' } },
    });
    expect(config.mobileSheet?.enabled).toBe(true);
    expect(config.datepicker?.calendar).toBe(BsCalendarGregorian);
    expect(config.datepicker?.labels?.nextMonth).toBe('ماه آینده');
    expect(config.datepicker?.labels?.previousMonth).toBe('ماه قبل');
    expect(config.avatar?.labels?.more?.(3)).toBe('3 نفر دیگر');
  });

  it('has one calendar in all components, unless one has its own', () => {
    const calendar = BsCalendarGregorian;
    expect(bsPersianConfig({ datepicker: { calendar } }).timeline?.calendar).toBe(calendar);
    const own = bsPersianConfig({ timeline: { calendar } });
    expect([own.datepicker?.calendar, own.timeline?.calendar]).toEqual([
      BsCalendarJalali,
      calendar,
    ]);
  });

  it('stays below the settings of a route', () => {
    const root = { locale: 'fa-u-nu-latn', datepicker: { labels: { nextMonth: 'ماه آینده' } } };
    TestBed.configureTestingModule({ providers: [providePersian(root)] });
    const route = createEnvironmentInjector(
      [provideBsConfig({ dialog: { labels: { cancel: 'نه' } } })],
      TestBed.inject(EnvironmentInjector),
    );
    const { locale, dialog, datepicker } = route.runInContext(ɵinjectBsConfig);
    expect(locale).toBe('fa-u-nu-latn');
    expect(dialog?.labels).toEqual({ confirm: 'تأیید', cancel: 'نه' });
    expect(datepicker?.labels?.nextMonth).toBe('ماه آینده');
  });
});
