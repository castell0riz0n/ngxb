import type { BsNumerals } from '@whiteink/ngxb';

export type { BsNumerals };
import { ɵtoPlainDigits } from '@whiteink/ngxb';

/** Marks that only tell the direction. */
const DIRECTION = /[\u200e\u200f\u061c\u202a-\u202e\u2066-\u2069]/g;
const MINUS = /[\u2212\u2012\u2013\ufe63\uff0d]/g;
/** Around a number that is pasted: `USD`, `ریال`, `Rs.`. */
const AROUND = /^[\p{L}\p{M}][\p{L}\p{M}.]*|[\p{L}\p{M}][\p{L}\p{M}.]*$/gu;
/** Where one sign could mean both, this is a group: `1,250`, but not `12,50` or `0,125`. */
const ONE_GROUP = /^-?[1-9]\d{0,2}[.,]\d{3}$/;
/** More than these are not exact in JavaScript. */
const MAX_DIGITS = 15;

/** Rounds the text of a number, half away from zero. */
function round(plain: string, decimals: number): string {
  const { isNegative, whole, fraction } = split(plain);
  if ((fraction?.length ?? 0) <= decimals) return plain;
  const digits = BigInt(whole + fraction!.slice(0, decimals) || '0');
  const isUp = fraction![decimals] >= '5';
  const text = String(isUp ? digits + 1n : digits).padStart(decimals + 1, '0');
  const at = text.length - decimals;
  const rounded = decimals ? `${text.slice(0, at)}.${text.slice(at)}` : text;
  return isNegative && /[1-9]/.test(rounded) ? `-${rounded}` : rounded;
}

function split(plain: string) {
  const isNegative = plain.startsWith('-');
  const [whole, fraction] = plain.slice(isNegative ? 1 : 0).split('.') as [string, string?];
  return { isNegative, whole, fraction };
}

/**
 * Writes and reads numbers as a language does. In between, a number is "plain": the text of it
 * with 0 to 9, `-` and `.`, as far as someone has typed it, such as `-` or `12.` or `12.50`.
 */
export class ɵNumberFormat {
  private readonly whole: Intl.NumberFormat;
  private readonly digits: string[];
  private readonly minus: string;
  private readonly point: string;
  private readonly group: string;

  constructor(locale: string, numerals?: BsNumerals) {
    this.whole = new Intl.NumberFormat(locale, { numberingSystem: numerals });
    const parts = this.whole.formatToParts(-1234567.8);
    const find = (type: string) => parts.find((part) => part.type === type)?.value ?? '';
    this.minus = find('minusSign') || '-';
    this.point = find('decimal') || '.';
    this.group = find('group');
    const digit = new Intl.NumberFormat(locale, { numberingSystem: numerals, useGrouping: false });
    this.digits = Array.from({ length: 10 }, (_, value) => digit.format(value));
  }

  /** The plain text of what was typed or pasted, or null if that is no number. */
  parse(text: string, isPasted = false): string | null {
    let plain = ɵtoPlainDigits(text).replace(DIRECTION, '').replace(MINUS, '-');
    if (isPasted)
      plain = plain
        .replace(/\p{Sc}/gu, '')
        .trim()
        .replace(AROUND, '');
    // Some languages put spaces between groups.
    plain = plain.replace(/\s/g, '');
    // The marks of Persian and Arabic mean the same in every language.
    const isPoint = (sign: string) =>
      sign === '٫' || sign === this.point || (sign === '.' && this.group !== '.');
    const isGroup = (sign: string) =>
      !isPoint(sign) && (sign === '٬' || sign === ',' || sign === this.group);
    const signs = [...plain.replace(/[\d-]/g, '')];
    // Written the way of another language: the last sign is the decimal one.
    const isForeign =
      isPasted &&
      signs.length > 0 &&
      isGroup(signs.at(-1)!) &&
      (signs.length > 1
        ? signs.slice(0, -1).every((sign) => sign === signs[0] && isPoint(sign))
        : /[.,]/.test(signs[0]) && !ONE_GROUP.test(plain));
    plain = [...plain]
      .map((sign) => {
        if (/[\d-]/.test(sign)) return sign;
        if (isPoint(sign)) return isForeign ? '' : '.';
        return isGroup(sign) ? (isForeign ? '.' : '') : 'x';
      })
      .join('');
    if (!/^-?\d*(\.\d*)?$/.test(plain)) return null;
    plain = plain.replace(/^(-?)0+(?=\d)/, '$1');
    return plain.replace(/\D/g, '').length > MAX_DIGITS ? null : plain;
  }

  /** `minDecimals` are filled with zeros. */
  format(plain: string, minDecimals = 0): string {
    const { isNegative, whole, fraction } = split(plain);
    if (!whole && !fraction)
      return (isNegative ? this.minus : '') + (plain.includes('.') ? this.point : '');
    const decimals = (fraction ?? '').padEnd(minDecimals, '0');
    const hasPoint = decimals || fraction !== undefined;
    return (
      (isNegative ? this.minus : '') +
      (whole && this.whole.format(BigInt(whole))) +
      (hasPoint ? this.point : '') +
      decimals.replace(/\d/g, (digit) => this.digits[+digit])
    );
  }

  /** The plain text of a value. */
  write(value: number | null | undefined, decimals: number): string {
    if (value == null || !Number.isFinite(value)) return '';
    // Very large and very small ones have an exponent.
    const text = /e/.test(String(value))
      ? value.toLocaleString('en-US', { useGrouping: false, maximumFractionDigits: 20 })
      : String(value);
    const rounded = round(text, decimals);
    return rounded.includes('.') ? rounded.replace(/\.?0+$/, '') : rounded;
  }

  /** The plain text with no more than these decimals. */
  round(plain: string, decimals: number): string {
    return round(plain, decimals);
  }

  /** How much of the number stands before a place in the text. Groups do not count. */
  count(text: string, end: number): number {
    return [...text.slice(0, end)].filter((sign) => this.isPart(sign)).length;
  }

  /** The place in the text after this much of the number. */
  place(text: string, count: number): number {
    let place = 0;
    for (const sign of text) {
      if (!count) break;
      place += sign.length;
      if (this.isPart(sign)) count--;
    }
    return place;
  }

  private isPart(sign: string): boolean {
    if (/[\p{Nd}\u2212-]/u.test(sign)) return true;
    return sign === this.point || sign === '٫' || (sign === '.' && this.group !== '.');
  }
}

export const ɵtoNumber = (plain: string): number | null =>
  // `|| 0`, because of -0.
  /\d/.test(plain) ? Number(plain) || 0 : null;
