import { Service } from '@angular/core';
import {
  BsNumerals,
  ɵformatSize,
  ɵinjectLocale,
  ɵnumberFormat,
  ɵtoPlainDigits,
  ɵwithNumerals,
} from '@whiteink/ngxb';

export interface BsNumberFormatOptions extends Intl.NumberFormatOptions {
  /** Default is the `locale` of the app. */
  locale?: string;
  /** Digits to use in place of the locale's own. */
  numerals?: BsNumerals;
}

export interface BsBytesFormatOptions extends Pick<BsNumberFormatOptions, 'locale' | 'numerals'> {
  /** How many bytes a kilobyte has: 1024 as in most systems, or 1000. Default 1024. */
  base?: 1000 | 1024;
  /** Places after the point, at most. Default 1. */
  digits?: number;
}

/** What a number can be. Nothing is written for `null` and `undefined`. */
export type BsNumberValue = number | bigint | null | undefined;

const ZERO = { latn: 0x30, arab: 0x660, arabext: 0x6f0 };

/** Writes numbers as people of a language do. */
@Service()
export class BsNumberFormatService {
  private readonly locale = ɵinjectLocale();

  formatNumber(value: BsNumberValue, options: BsNumberFormatOptions = {}): string {
    if (value == null) return '';
    const { locale = this.locale, numerals, ...rest } = options;
    return ɵnumberFormat(ɵwithNumerals(locale, numerals), rest).format(value);
  }

  /** `currency` is a code such as `'EUR'`. */
  formatCurrency(
    value: BsNumberValue,
    currency: string,
    options: BsNumberFormatOptions = {},
  ): string {
    return this.formatNumber(value, { ...options, style: 'currency', currency });
  }

  /** 0.25 is 25 %. */
  formatPercent(value: BsNumberValue, options: BsNumberFormatOptions = {}): string {
    return this.formatNumber(value, { ...options, style: 'percent' });
  }

  /** Such as `1.2K`. */
  formatCompact(value: BsNumberValue, options: BsNumberFormatOptions = {}): string {
    return this.formatNumber(value, {
      maximumFractionDigits: 1,
      ...options,
      notation: 'compact',
    });
  }

  /** Such as `1.5 kB`. */
  formatBytes(
    bytes: number | null | undefined,
    { locale = this.locale, numerals, base, digits }: BsBytesFormatOptions = {},
  ): string {
    if (bytes == null) return '';
    return ɵformatSize(bytes, ɵwithNumerals(locale, numerals), base, digits);
  }

  /** Changes the digits in a text, of whatever script they are. The rest stays as it is. */
  convertDigits(text: string, numerals: BsNumerals): string {
    const plain = ɵtoPlainDigits(text);
    if (numerals === 'latn') return plain;
    return plain.replace(/\d/g, (digit) => String.fromCodePoint(ZERO[numerals] + Number(digit)));
  }
}
