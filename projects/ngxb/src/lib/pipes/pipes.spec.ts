import { Component, Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BsConfig, provideBsConfig } from '@whiteink/ngxb';
import {
  BsCurrencyPipe,
  BsDateTimePipe,
  BsDigitsPipe,
  BsDurationPipe,
  BsFileSizePipe,
  BsHighlightPipe,
  BsInitialsPipe,
  BsJoinPipe,
  BsMaskPipe,
  BsNumberFormatPipe,
  BsPluralPipe,
  BsSafeHtmlPipe,
  BsTimeAgoPipe,
  BsTruncatePipe,
  BsWeekPipe,
} from './public-api';

const open = <T>(pipe: Type<T>, config: BsConfig = { locale: 'en' }): T => {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({ providers: [pipe, provideBsConfig(config)] });
  return TestBed.inject(pipe);
};
const plain = (text: string) => text.replace(/\s/g, ' ');
const MOMENT = '2026-12-27T05:24:00Z';

it('nothing is an empty text', () => {
  for (const nothing of [null, undefined]) {
    const texts = [
      open(BsDateTimePipe).transform(nothing),
      open(BsTimeAgoPipe).transform(nothing),
      open(BsWeekPipe).transform(nothing),
      open(BsDurationPipe).transform(nothing),
      open(BsNumberFormatPipe).transform(nothing),
      open(BsCurrencyPipe).transform(nothing, 'EUR'),
      open(BsFileSizePipe).transform(nothing),
      open(BsDigitsPipe).transform(nothing, 'arab'),
      open(BsTruncatePipe).transform(nothing),
      open(BsHighlightPipe).transform(nothing, nothing),
      open(BsInitialsPipe).transform(nothing),
      open(BsMaskPipe).transform(nothing, '00-00'),
      open(BsJoinPipe).transform(nothing),
      open(BsPluralPipe).transform(nothing, { other: '#' }),
    ];
    expect(texts.join('')).toBe('');
  }
});

describe('dates', () => {
  it('bsDateTime takes the nearest settings', () => {
    const datetime = { calendar: 'persian', timeZone: 'Asia/Tehran' } as const;
    const pipe = open(BsDateTimePipe, { locale: 'fa', datetime });
    expect(pipe.transform(MOMENT, { dateStyle: 'short', timeStyle: 'short' })).toBe(
      '۱۴۰۵/۱۰/۶, ۸:۵۴',
    );
    const options = { locale: 'en', calendar: 'gregorian', useUtc: true } as const;
    expect(plain(pipe.transform(MOMENT, { ...options, timeStyle: 'short' }))).toBe('5:24 AM');
    expect(pipe.transform('no date')).toBe('');
  });

  it('bsWeek', () => {
    const day = '2027-01-01';
    const pipe = open(BsWeekPipe);
    expect(pipe.transform(day)).toBe('53');
    expect(pipe.transform(day, { firstDayOfWeek: 7 })).toBe('1');
    expect(pipe.transform('no date')).toBe('');
    // It is Saturday in Tehran already, the first day of a Jalali week.
    const friday = '2026-03-27T21:00:00Z';
    const datetime = { calendar: 'persian', timeZone: 'Asia/Tehran' } as const;
    const nearest = open(BsWeekPipe, { locale: 'fa', datetime });
    expect(nearest.transform(friday)).toBe('۲');
    expect(nearest.transform(friday, { timeZone: 'UTC', locale: 'en' })).toBe('1');
  });

  it('bsTimeAgo', () => {
    const pipe = open(BsTimeAgoPipe);
    expect(pipe.transform('2026-12-27T05:19:00Z', MOMENT)).toBe('5 minutes ago');
    expect(pipe.transform('2026-12-29T05:24:00Z', MOMENT, { locale: 'fa' })).toBe('۲ روز دیگر');
    expect(pipe.transform(new Date())).toBe('now');
  });

  it.each([
    [5_045_999, 'short', {}, '1h 24m'],
    [5_045, 'long', { unit: 's' }, '1 hour 24 minutes'],
    [5_045_999, 'HH:mm:ss', {}, '01:24:05'],
    [90 * 60_000, 'mm:ss', {}, '90:00'],
    [1_234, 'ss.SSS', {}, '01.234'],
    [-61_000, 'short', { units: 1 }, '-1m'],
    [999, 'short', {}, '0s'],
    [NaN, 'short', {}, ''],
    [5_045, 'HH:mm', { unit: 's', locale: 'fa' }, '۰۱:۲۴'],
  ] as const)('bsDuration %d %s', (value, format, options, text) => {
    expect(open(BsDurationPipe).transform(value, format, options)).toBe(text);
  });
});

it('numbers', () => {
  const de = { locale: 'de' };
  expect(open(BsNumberFormatPipe, de).transform(1234.5)).toBe('1.234,5');
  expect(open(BsNumberFormatPipe).transform(3_400_000, { notation: 'compact' })).toBe('3.4M');
  expect(plain(open(BsCurrencyPipe, de).transform(5, 'EUR'))).toBe('5,00 €');
  expect(open(BsCurrencyPipe).transform(5, 'EUR', { numerals: 'arabext' })).toBe('€۵٫۰۰');
  expect(plain(open(BsFileSizePipe).transform(1536))).toBe('1.5 kB');
  expect(open(BsDigitsPipe).transform('AB-12', 'arabext')).toBe('AB-۱۲');
});

describe('texts', () => {
  it.each([
    ['A short text', 20, {}, 'A short text'],
    ['A short text', 5, {}, 'A sho…'],
    ['A short text', 5, { by: 'word' }, 'A…'],
    ['A short text', 7, { by: 'word' }, 'A short…'],
    ['Donaudampfschiff', 5, { by: 'word' }, 'Donau…'],
    ['👨‍👩‍👧👨‍👩‍👧👨‍👩‍👧', 2, {}, '👨‍👩‍👧👨‍👩‍👧…'],
    ['A short text', 2, { ellipsis: ' [...]' }, 'A [...]'],
    ['A short text', 0, {}, '…'],
  ] as const)('bsTruncate %s to %d', (text, length, options, short) => {
    expect(open(BsTruncatePipe).transform(text, length, options)).toBe(short);
  });

  it.each([
    ['Ada Lovelace', 'love', 'Ada <mark>Love</mark>lace'],
    ['Zoë', 'zoe', '<mark>Zoë</mark>'],
    ['a.*b', '.*', 'a<mark>.*</mark>b'],
    ['<img src=x onerror=alert(1)>', 'img', '&lt;<mark>img</mark> src=x onerror=alert(1)&gt;'],
    ['a & b', '&', 'a <mark>&amp;</mark> b'],
    ['a & b', 'amp', 'a &amp; b'],
    ['abc', ' ', 'abc'],
  ])('bsHighlight %s', (text, query, html) => {
    expect(open(BsHighlightPipe).transform(text, query)).toBe(html);
  });

  it('bsInitials, bsMask', () => {
    expect(open(BsInitialsPipe).transform('Ada Lovelace')).toBe('AL');
    expect(open(BsInitialsPipe).transform('سارا احمدی')).toBe('س\u200cا');
    const mask = open(BsMaskPipe);
    expect(mask.transform('1234567890', '(000) 000-0000')).toBe('(123) 456-7890');
    expect(mask.transform('۱۲۳۴', '00 00')).toBe('12 34');
    expect(mask.transform(12, '00-00')).toBe('12');
  });

  it('bsJoin', () => {
    const pipe = open(BsJoinPipe);
    expect(pipe.transform(['a', null, '', 0])).toBe('a, 0');
    expect(pipe.transform(['a', 'b', 'c'], 'and')).toBe('a, b, and c');
    const people = [{ name: 'Sara' }, { name: 'Tom' }];
    expect(pipe.transform(people, 'or', 'name')).toBe('Sara or Tom');
    expect(pipe.transform(people, '/', ({ name }) => name[0])).toBe('S/T');
  });

  it('bsPlural', () => {
    const forms = { '=0': 'none', one: '# file', other: '# files' } as const;
    const write = (count: number) => open(BsPluralPipe).transform(count, forms);
    expect([0, 1, 1234].map(write)).toEqual(['none', '1 file', '1,234 files']);
    const ordinal = { one: '#st', two: '#nd', few: '#rd', other: '#th' };
    const options = { type: 'ordinal' } as const;
    expect(open(BsPluralPipe).transform(22, ordinal, options)).toBe('22nd');
    const arabic = { two: 'ملفان', few: '# ملفات', other: '# ملف' };
    const ar = open(BsPluralPipe, { locale: 'ar-EG' });
    expect([2, 3].map((count) => ar.transform(count, arabic))).toEqual(['ملفان', '٣ ملفات']);
  });
});

it('Angular keeps the marks, and only bsSafeHtml lets HTML through as it is', () => {
  @Component({
    imports: [BsHighlightPipe, BsSafeHtmlPipe],
    template: `
      <p [innerHTML]="'<b>bold</b>' | bsHighlight: 'bold'"></p>
      <p [innerHTML]="html | bsSafeHtml"></p>
      <p [innerHTML]="html"></p>
    `,
  })
  class Page {
    readonly html = '<button onclick="x()">A</button>';
  }
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  const fixture = TestBed.createComponent(Page);
  fixture.detectChanges();
  const [marked, trusted, checked] = fixture.nativeElement.querySelectorAll('p');
  expect(marked.innerHTML).toBe('&lt;b&gt;<mark>bold</mark>&lt;/b&gt;');
  expect(trusted.querySelector('button').getAttribute('onclick')).toBe('x()');
  expect(checked.innerHTML).toBe('A');
  vi.restoreAllMocks();
});
