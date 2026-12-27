import { inject, Service, Signal } from '@angular/core';
import {
  ɵBsBrowser,
  ɵDAY,
  ɵHOUR,
  ɵinjectBsConfig,
  ɵinjectLocale,
  ɵlisten,
  ɵMINUTE,
  ɵoffsetAt,
  ɵSECOND,
  ɵtextToMs,
  ɵtoPlainDigits,
  ɵwallToMs,
} from '@whiteink/ngxb';
import type { BsDateStruct } from '@whiteink/ngxb/datepicker';
import { BsDateTimeCalendar, toCalendar } from './calendars';

/** What a calendar and a clock on the wall show. What is left out of the time is 0. */
export interface BsDateTimeParts extends BsDateStruct {
  hour?: number;
  minute?: number;
  second?: number;
  millisecond?: number;
  /** What the date counts in. Default is the Gregorian calendar. */
  calendar?: BsDateTimeCalendar;
}

/** A date that says what it counts in, so that it can be given back to the service. */
export interface BsCalendarDate extends BsDateStruct {
  calendar: BsDateTimeCalendar;
}

/**
 * A number is in milliseconds, and `unix` in seconds. A text is ISO 8601, such as
 * `2026-12-27T07:24:00+02:00`, or `2026/12/27 07:24`, with digits of any script.
 */
export type BsDateTimeInput = Date | number | { unix: number } | string | BsDateTimeParts;

export interface BsZoneOptions {
  /** Such as `'Europe/Berlin'`. Default is that of the settings, or else where the browser is. */
  timeZone?: string;
  /** The same as `timeZone: 'UTC'`. */
  useUtc?: boolean;
}

export interface BsDateTimeFormatOptions
  extends BsZoneOptions, Omit<Intl.DateTimeFormatOptions, 'calendar' | 'timeZone'> {
  /**
   * Default is that of the settings, or else what people with this locale use. The offset of a
   * `BsCalendarHijri` does not count here.
   */
  calendar?: BsDateTimeCalendar;
  /** Default is the `locale` of the app. */
  locale?: string;
}

export interface BsAddOptions extends BsZoneOptions {
  /** Whose months and years are added. Default is that of the settings, or else the Gregorian. */
  calendar?: BsDateTimeCalendar;
}

export type BsTimeUnit =
  'year' | 'month' | 'week' | 'day' | 'hour' | 'minute' | 'second' | 'millisecond';

const EPOCH = toCalendar().toJulianDay({ year: 1970, month: 1, day: 1 });
const EXACT: Partial<Record<BsTimeUnit, number>> = {
  hour: ɵHOUR,
  minute: ɵMINUTE,
  second: ɵSECOND,
  millisecond: 1,
};
/** From how many on the next unit is better, so that nothing is “60 minutes ago”. */
const RELATIVE = [
  ['second', ɵSECOND, 60],
  ['minute', ɵMINUTE, 60],
  ['hour', ɵHOUR, 24],
  ['day', ɵDAY, 7],
  ['week', 7 * ɵDAY, 5],
  ['month', 30.436875 * ɵDAY, 12],
  ['year', 365.2425 * ɵDAY, Infinity],
] as const;

/** Chrome writes `57870417 12:00 AM` for a Hebrew date in Hebrew, unless its parts are named. */
const HEBREW: Record<string, Intl.DateTimeFormatOptions> = {
  full: { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' },
  long: { day: 'numeric', month: 'long', year: 'numeric' },
  medium: { day: 'numeric', month: 'long', year: 'numeric' },
  short: { day: 'numeric', month: 'long', year: 'numeric' },
};

// Creating an Intl formatter is slow, and a list on screen needs many alike.
const formats = new Map<string, Intl.DateTimeFormat>();

/**
 * Dates and times between zones and calendars. The rules of the zones, also for summer time, come
 * from `Intl`. When clocks go back, a time comes twice, and the first one counts. One that is left
 * out in spring is as much later. What is no date throws a `RangeError`; ask `isValid()` before.
 */
@Service()
export class BsDateTimeService {
  private readonly browser = inject(ɵBsBrowser);
  private readonly locale = ɵinjectLocale();
  private readonly config = ɵinjectBsConfig().datetime ?? {};
  private clock?: Signal<Date>;

  /** The time, new each minute and when people come back to the page. For “5 minutes ago”. */
  get now(): Signal<Date> {
    return (this.clock ??= this.browser.watch(
      new Date(),
      () => new Date(),
      (update, window) => {
        const timer = setInterval(update, ɵMINUTE);
        const end = ɵlisten(window.document, ['visibilitychange'], update);
        return () => {
          clearInterval(timer);
          end();
        };
      },
    ));
  }

  isValid(input: BsDateTimeInput | null | undefined): input is BsDateTimeInput {
    return input != null && !Number.isNaN(this.read(input, 'UTC'));
  }

  /** The moment. A text or parts without a zone are in UTC. */
  toUtc(input: BsDateTimeInput): Date {
    return new Date(this.toMs(input, 'UTC'));
  }

  /** For a server, such as `2026-12-27T05:24:00.000Z`. */
  toUtcIso(input: BsDateTimeInput): string {
    return this.toUtc(input).toISOString();
  }

  /** The moment. A text or parts without a zone are what clocks show here, or in `timeZone`. */
  toLocal(input: BsDateTimeInput, timeZone?: string): Date {
    return new Date(this.toMs(input, this.zone({ timeZone })));
  }

  /** With the offset, such as `2026-12-27T07:24:00+02:00`. */
  toLocalIso(input: BsDateTimeInput, timeZone?: string): string {
    const zone = this.zone({ timeZone });
    const ms = this.toMs(input, zone);
    const offset = ɵoffsetAt(ms, zone);
    const wall = new Date(ms + offset).toISOString().replace('.000', '').slice(0, -1);
    const [hours, minutes] = [Math.abs(offset) / ɵHOUR, (Math.abs(offset) % ɵHOUR) / ɵMINUTE];
    const write = (value: number) => String(Math.floor(value)).padStart(2, '0');
    return `${wall}${offset < 0 ? '-' : '+'}${write(hours)}:${write(minutes)}`;
  }

  /** What the calendar and the clocks show there. A text without a zone is in UTC. */
  fromUtcToTimezone(
    input: BsDateTimeInput,
    timeZone: string,
    calendar?: BsDateTimeCalendar,
  ): Required<Omit<BsDateTimeParts, 'calendar'>> & Pick<BsDateTimeParts, 'calendar'> {
    const { day, time } = this.wall(this.toMs(input, 'UTC'), timeZone);
    return {
      ...toCalendar(calendar).fromJulianDay(day),
      hour: Math.floor(time / ɵHOUR),
      minute: Math.floor(time / ɵMINUTE) % 60,
      second: Math.floor(time / ɵSECOND) % 60,
      millisecond: time % ɵSECOND,
      ...(calendar && { calendar }),
    };
  }

  /** The moment at which clocks there show this. */
  fromTimezoneToUtc(wallClock: BsDateTimeParts | string, timeZone: string): Date {
    return this.toLocal(wallClock, timeZone);
  }

  /** The same day in another calendar. */
  convertCalendar(
    input: BsDateTimeInput,
    calendar: BsDateTimeCalendar,
    options: BsZoneOptions = {},
  ): BsCalendarDate {
    const zone = this.zone(options);
    const { day } = this.wall(this.toMs(input, zone), zone);
    return { ...toCalendar(calendar).fromJulianDay(day), calendar };
  }

  /** Takes the options of `Intl.DateTimeFormat`. Without any, it is a date and a time. */
  format(input: BsDateTimeInput, options: BsDateTimeFormatOptions = {}): string {
    const {
      calendar = this.config.calendar,
      locale = this.locale,
      timeZone,
      useUtc,
      numberingSystem,
      ...parts
    } = options;
    const zone = this.zone({ timeZone, useUtc });
    const ms = this.toMs(input, zone);
    const look = Object.values(parts).some((part) => part !== undefined)
      ? parts
      : ({ dateStyle: 'medium', timeStyle: 'short' } as const);
    const all: Intl.DateTimeFormatOptions = { ...look, timeZone: zone, numberingSystem };
    if (calendar) {
      const { id, intlId } = toCalendar(calendar);
      if (!intlId) throw new RangeError(`BsDateTimeService: Intl has no calendar "${id}".`);
      all.calendar = intlId;
    }
    if (all.dateStyle && !all.timeStyle && all.calendar === 'hebrew' && /^he\b/.test(locale)) {
      Object.assign(all, HEBREW[all.dateStyle], { dateStyle: undefined });
    }
    const key = `${locale}|${JSON.stringify(all)}`;
    let format = formats.get(key);
    if (!format) formats.set(key, (format = new Intl.DateTimeFormat(locale, all)));
    return format.format(ms);
  }

  /** Such as `2 hours ago`, or `in 3 days`. With `numeric: 'auto'` also `yesterday`. */
  formatRelative(
    input: BsDateTimeInput,
    baseDate: BsDateTimeInput = new Date(),
    locale = this.locale,
    options: Intl.RelativeTimeFormatOptions = {},
  ): string {
    const zone = this.zone({});
    const distance = this.toMs(input, zone) - this.toMs(baseDate, zone);
    const [unit, size] = RELATIVE.find(
      ([, size, limit]) => Math.abs(Math.round(distance / size)) < limit,
    )!;
    const value = Math.round(distance / size);
    const numeric = value ? options.numeric : 'auto';
    return new Intl.RelativeTimeFormat(locale, { ...options, numeric }).format(value, unit);
  }

  /** How far clocks there are ahead of UTC: 210 in Tehran, and -300 in New York in winter. */
  getTimeZoneOffsetMinutes(date: BsDateTimeInput, timeZone?: string): number {
    const zone = this.zone({ timeZone });
    return ɵoffsetAt(this.toMs(date, zone), zone) / ɵMINUTE;
  }

  /** On a server, that of the server. */
  getBrowserTimeZone(): string {
    return new Intl.DateTimeFormat().resolvedOptions().timeZone;
  }

  listSupportedTimeZones(): string[] {
    const known = Intl.supportedValuesOf?.('timeZone') ?? [this.getBrowserTimeZone()];
    return [...new Set([...known, 'UTC'])].sort();
  }

  /** Whether the calendar on the wall shows the same day for both. */
  isSameDay(a: BsDateTimeInput, b: BsDateTimeInput, options: BsZoneOptions = {}): boolean {
    const zone = this.zone(options);
    const [first, second] = [a, b].map((input) => this.wall(this.toMs(input, zone), zone).day);
    return first === second;
  }

  /** The first moment of the day. It is 1:00 where clocks go forward at midnight. */
  startOfDay(input: BsDateTimeInput, options: BsZoneOptions = {}): Date {
    return this.dayAfter(input, 0, options);
  }

  /** The last millisecond of the day. */
  endOfDay(input: BsDateTimeInput, options: BsZoneOptions = {}): Date {
    return new Date(this.dayAfter(input, 1, options).getTime() - 1);
  }

  /**
   * Days and more keep the time that clocks show, also over the change to summer time. The 31st
   * becomes the last day of a shorter month. Hours and less are exact.
   */
  add(
    input: BsDateTimeInput,
    amount: number,
    unit: BsTimeUnit,
    { calendar, ...options }: BsAddOptions = {},
  ): Date {
    const zone = this.zone(options);
    const ms = this.toMs(input, zone);
    const size = EXACT[unit];
    if (size || !amount) return new Date(ms + amount * (size ?? 0));
    if (!Number.isInteger(amount)) {
      throw new RangeError(`BsDateTimeService: ${amount} is not a whole number of ${unit}s.`);
    }
    const system = toCalendar(calendar ?? this.config.calendar);
    const { day, time } = this.wall(ms, zone);
    const [count, period] = {
      year: [amount, 'y'] as const,
      month: [amount, 'm'] as const,
      week: [7 * amount, 'd'] as const,
      day: [amount, 'd'] as const,
    }[unit as 'day'];
    const next = system.toJulianDay(system.getNext(system.fromJulianDay(day), period, count));
    return new Date(ɵwallToMs((next - EPOCH) * ɵDAY + time, zone));
  }

  private dayAfter(input: BsDateTimeInput, days: number, options: BsZoneOptions): Date {
    const zone = this.zone(options);
    const { day } = this.wall(this.toMs(input, zone), zone);
    return new Date(ɵwallToMs((day + days - EPOCH) * ɵDAY, zone));
  }

  private zone({ timeZone, useUtc }: BsZoneOptions): string | undefined {
    return useUtc ? 'UTC' : (timeZone ?? this.config.timeZone);
  }

  /** The number of the day, and the time since midnight that clocks show. */
  private wall(ms: number, timeZone?: string): { day: number; time: number } {
    const wall = ms + ɵoffsetAt(ms, timeZone);
    const days = Math.floor(wall / ɵDAY);
    return { day: days + EPOCH, time: wall - days * ɵDAY };
  }

  private toMs(input: BsDateTimeInput, timeZone?: string): number {
    const ms = this.read(input, timeZone);
    if (Number.isNaN(ms)) {
      const shown = typeof input === 'object' ? JSON.stringify(input) : input;
      throw new RangeError(`BsDateTimeService: ${shown} is no date.`);
    }
    return ms;
  }

  /** Gives `NaN` for what is no date. */
  private read(input: BsDateTimeInput, timeZone?: string): number {
    if (typeof input === 'string') return ɵtextToMs(ɵtoPlainDigits(input).trim(), timeZone);
    if (typeof input === 'number') return new Date(input).getTime();
    if (input instanceof Date) return input.getTime();
    if (typeof input !== 'object' || !input) return NaN;
    if ('unix' in input) return new Date(input.unix * ɵSECOND).getTime();
    const { hour = 0, minute = 0, second = 0, millisecond = 0 } = input;
    const calendar = toCalendar(input.calendar);
    const isTime = [
      [hour, 24],
      [minute, 60],
      [second, 60],
      [millisecond, 1000],
    ].every(([value, end]) => Number.isInteger(value) && value >= 0 && value < end);
    if (!isTime || !calendar.isValid(input)) return NaN;
    const time = hour * ɵHOUR + minute * ɵMINUTE + second * ɵSECOND + millisecond;
    return ɵwallToMs((calendar.toJulianDay(input) - EPOCH) * ɵDAY + time, timeZone);
  }
}
