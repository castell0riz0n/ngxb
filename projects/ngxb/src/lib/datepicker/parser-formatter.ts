import { inject, Service } from '@angular/core';
import type { BsDateStruct } from './calendars/calendar';
import { BsDatepickerI18n, BsI18nContext, formatNumber } from './i18n';

/** Turns typed text into a date and back, in the calendar and locale on screen. */
@Service({ factory: () => new BsDatePatternParserFormatter() })
export abstract class BsDateParserFormatter {
  abstract format(date: BsDateStruct, pattern: string, ctx: BsI18nContext): string;
  /** `null` when the text is not a date. */
  abstract parse(text: string, pattern: string, ctx: BsI18nContext): BsDateStruct | null;
}

const TOKENS = /YYYY|MMMM|MMM|MM|M|DD|D/g;
const SEPARATOR = '(?:\\s*[/.,-]\\s*|\\s+)';
/** Invisible characters that set the text direction; they often come along when pasting. */
const DIRECTION_MARKS = /[\u061C\u200E\u200F\u202A-\u202E\u2066-\u2069]/g;

/**
 * Patterns use the tokens `YYYY`, `MM`, `M`, `DD`, `D`, `MMM` (short month name) and `MMMM`
 * (full month name). When reading, `/`, `-`, `.`, `,` and spaces are interchangeable, and
 * Persian and Arabic digits are accepted in every locale, beside the locale's own.
 */
export class BsDatePatternParserFormatter extends BsDateParserFormatter {
  private readonly i18n = inject(BsDatepickerI18n);

  format(date: BsDateStruct, pattern: string, ctx: BsI18nContext): string {
    const { year, month, day } = date;
    return pattern.replace(TOKENS, (token) => {
      if (token === 'YYYY') return formatNumber(year, ctx.locale, 4);
      if (token === 'MMMM') return this.i18n.getMonthFullName(month, year, ctx);
      if (token === 'MMM') return this.i18n.getMonthShortName(month, year, ctx);
      return formatNumber(token[0] === 'M' ? month : day, ctx.locale, token.length);
    });
  }

  parse(text: string, pattern: string, ctx: BsI18nContext): BsDateStruct | null {
    const input = normalize(text, ctx.locale);
    // Month names can depend on the year: Hebrew leap years have two months of Adar.
    const year = Number(/(?<!\d)\d{4}(?!\d)/.exec(input)?.[0] ?? NaN);
    const date = { year, month: NaN, day: NaN };
    const readers: ((part: string) => void)[] = [];
    let expression = '';
    let end = 0;

    for (const { 0: token, index } of pattern.matchAll(TOKENS)) {
      expression += literal(pattern.slice(end, index));
      end = index + token.length;
      if (token === 'YYYY') {
        expression += '(\\d{4})';
        readers.push((part) => (date.year = Number(part)));
      } else if (token.length > 2) {
        if (isNaN(year)) return null;
        const names = this.getMonthNames(token, year, ctx);
        const longestFirst = [...names].sort((a, b) => b.length - a.length);
        expression += `(${longestFirst.map(escape).join('|')})`;
        readers.push((part) => (date.month = names.indexOf(part.toLowerCase()) + 1));
      } else {
        expression += '(\\d{1,2})';
        const key = token[0] === 'M' ? 'month' : 'day';
        readers.push((part) => (date[key] = Number(part)));
      }
    }
    expression += literal(pattern.slice(end));

    const parts = new RegExp(`^${expression}$`, 'i').exec(input);
    if (!parts) return null;
    readers.forEach((read, i) => read(parts[i + 1]));
    return ctx.calendar.isValid(date) ? date : null;
  }

  private getMonthNames(token: string, year: number, ctx: BsI18nContext): string[] {
    return Array.from({ length: ctx.calendar.getMonths(year) }, (_, i) => {
      const name =
        token === 'MMMM'
          ? this.i18n.getMonthFullName(i + 1, year, ctx)
          : this.i18n.getMonthShortName(i + 1, year, ctx);
      return normalize(name, ctx.locale).toLowerCase();
    });
  }
}

/** Plain digits and spaces, without direction marks. */
function normalize(text: string, locale: string): string {
  return Array.from({ length: 10 }, (_, digit) => digit)
    .reduce((result, digit) => result.replaceAll(formatNumber(digit, locale), String(digit)), text)
    .replace(DIRECTION_MARKS, '')
    .replace(/[\u06F0-\u06F9]/g, (digit) => String(digit.charCodeAt(0) - 0x06f0))
    .replace(/[\u0660-\u0669]/g, (digit) => String(digit.charCodeAt(0) - 0x0660))
    .trim();
}

function literal(text: string): string {
  if (!text) return '';
  return /^[\s/.,-]+$/.test(text) ? SEPARATOR : escape(text);
}

function escape(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\/-]/g, '\\$&');
}
