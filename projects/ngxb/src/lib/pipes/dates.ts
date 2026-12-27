import { inject, Pipe, PipeTransform } from '@angular/core';
import {
  ɵformatTokens,
  ɵformatWords,
  ɵinjectBsConfig,
  ɵinjectLocale,
  ɵnumberFormat,
  ɵSECOND,
} from '@whiteink/ngxb';
import {
  BsDateTimeFormatOptions,
  BsDateTimeInput,
  BsDateTimeService,
  BsWeekOptions,
} from '@whiteink/ngxb/datetime';

/**
 * A date and a time in any calendar and time zone, such as
 * `{{ order.at | bsDateTime: { dateStyle: 'long', timeZone: 'Asia/Tehran' } }}`. What is no date
 * gives an empty text.
 */
@Pipe({ name: 'bsDateTime' })
export class BsDateTimePipe implements PipeTransform {
  private readonly dates = inject(BsDateTimeService);
  private readonly locale = ɵinjectLocale();
  private readonly config = ɵinjectBsConfig().datetime;

  transform(
    value: BsDateTimeInput | null | undefined,
    options: BsDateTimeFormatOptions = {},
  ): string {
    if (!this.dates.isValid(value)) return '';
    const { calendar = this.config?.calendar, timeZone = this.config?.timeZone } = options;
    return this.dates.format(value, { locale: this.locale, ...options, calendar, timeZone });
  }
}

export interface BsWeekPipeOptions extends BsWeekOptions {
  /** Default is the `locale` of the app. */
  locale?: string;
}

/**
 * The number of the week, such as `53`. It is the ISO week, unless the calendar or the options begin
 * weeks on another day than Monday: `{{ day | bsWeek: { firstDayOfWeek: 7 } }}`. For the year that it
 * counts in, use `getWeek` of the service.
 */
@Pipe({ name: 'bsWeek' })
export class BsWeekPipe implements PipeTransform {
  private readonly dates = inject(BsDateTimeService);
  private readonly locale = ɵinjectLocale();
  private readonly config = ɵinjectBsConfig().datetime;

  transform(
    value: BsDateTimeInput | null | undefined,
    { locale = this.locale, ...options }: BsWeekPipeOptions = {},
  ): string {
    if (!this.dates.isValid(value)) return '';
    const { calendar = this.config?.calendar, timeZone = this.config?.timeZone } = options;
    const { week } = this.dates.getWeek(value, { ...options, calendar, timeZone });
    return ɵnumberFormat(locale).format(week);
  }
}

export interface BsTimeAgoOptions extends Intl.RelativeTimeFormatOptions {
  /** Default is the `locale` of the app. */
  locale?: string;
}

/**
 * Such as `5 minutes ago`, or `in 2 days`. A pipe only runs again when what it gets changes, so give
 * it the signal of the service, to stay true: `{{ comment.at | bsTimeAgo: dates.now() }}`.
 */
@Pipe({ name: 'bsTimeAgo' })
export class BsTimeAgoPipe implements PipeTransform {
  private readonly dates = inject(BsDateTimeService);
  private readonly locale = ɵinjectLocale();

  transform(
    value: BsDateTimeInput | null | undefined,
    now: BsDateTimeInput = new Date(),
    { locale = this.locale, ...options }: BsTimeAgoOptions = {},
  ): string {
    return this.dates.isValid(value) ? this.dates.formatRelative(value, now, locale, options) : '';
  }
}

export interface BsDurationOptions {
  /** What the number counts. Default `'ms'`. */
  unit?: 'ms' | 's';
  /** Of `short` and `long`, how many units at most. Default 2. */
  units?: number;
  /** Default is the `locale` of the app. */
  locale?: string;
}

/**
 * A length of time: `short` is `1h 24m`, `long` is `1 hour 24 minutes`, and anything else is made of
 * tokens, such as `HH:mm:ss` for `01:24:05`. The largest unit takes what is above it.
 */
@Pipe({ name: 'bsDuration' })
export class BsDurationPipe implements PipeTransform {
  private readonly locale = ɵinjectLocale();

  transform(
    value: number | null | undefined,
    format: 'short' | 'long' | (string & {}) = 'short',
    { unit = 'ms', units = 2, locale = this.locale }: BsDurationOptions = {},
  ): string {
    if (value == null || !Number.isFinite(value)) return '';
    const ms = Math.abs(value) * (unit === 's' ? ɵSECOND : 1);
    const sign = value < 0 ? '-' : '';
    // A second counts once it is over, unlike in a countdown.
    const whole = Math.floor(ms / ɵSECOND) * ɵSECOND;
    if (format === 'short' || format === 'long') {
      const unitDisplay = format === 'short' ? 'narrow' : 'long';
      const text = ɵformatWords(whole, units, (count, unit) =>
        ɵnumberFormat(locale, { style: 'unit', unit, unitDisplay }).format(count),
      );
      return sign + text;
    }
    const text = ɵformatTokens(format.includes('S') ? ms : whole, format, (count, digits) =>
      ɵnumberFormat(locale, { minimumIntegerDigits: digits, useGrouping: false }).format(count),
    );
    return sign + text;
  }
}
