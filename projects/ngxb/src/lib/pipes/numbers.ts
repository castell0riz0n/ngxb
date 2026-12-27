import { inject, Pipe, PipeTransform } from '@angular/core';
import { BsNumerals, ɵinjectLocale } from '@whiteink/ngxb';
import {
  BsBytesFormatOptions,
  BsNumberFormatOptions,
  BsNumberFormatService,
  BsNumberValue,
} from '@whiteink/ngxb/services';

/** A number as people write it, such as `{{ 1234567 | bsNumber: { notation: 'compact' } }}` for `1.2M`. */
@Pipe({ name: 'bsNumber' })
export class BsNumberFormatPipe implements PipeTransform {
  private readonly numbers = inject(BsNumberFormatService);
  private readonly locale = ɵinjectLocale();

  transform(value: BsNumberValue, options: BsNumberFormatOptions = {}): string {
    return this.numbers.formatNumber(value, { locale: this.locale, ...options });
  }
}

/** Money, such as `{{ price | bsCurrency: 'EUR' }}`. In a table, `.font-tabular-nums` keeps the digits in line. */
@Pipe({ name: 'bsCurrency' })
export class BsCurrencyPipe implements PipeTransform {
  private readonly numbers = inject(BsNumberFormatService);
  private readonly locale = ɵinjectLocale();

  transform(value: BsNumberValue, currency: string, options: BsNumberFormatOptions = {}): string {
    return this.numbers.formatCurrency(value, currency, { locale: this.locale, ...options });
  }
}

/** The size of a file, such as `1.5 kB`. A kilobyte has 1024 bytes, or 1000 with `{ base: 1000 }`. */
@Pipe({ name: 'bsFileSize' })
export class BsFileSizePipe implements PipeTransform {
  private readonly numbers = inject(BsNumberFormatService);
  private readonly locale = ɵinjectLocale();

  transform(bytes: number | null | undefined, options: BsBytesFormatOptions = {}): string {
    return this.numbers.formatBytes(bytes, { locale: this.locale, ...options });
  }
}

/** Only changes the digits of a text, such as a number plate: `{{ 'AB-12' | bsDigits: 'arabext' }}`. */
@Pipe({ name: 'bsDigits' })
export class BsDigitsPipe implements PipeTransform {
  private readonly numbers = inject(BsNumberFormatService);

  transform(value: string | number | null | undefined, numerals: BsNumerals): string {
    return this.numbers.convertDigits(String(value ?? ''), numerals);
  }
}
