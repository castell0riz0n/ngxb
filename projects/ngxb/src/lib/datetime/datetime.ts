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
  ɵweekendOf,
} from '@whiteink/ngxb';
import { BsCalendar, BsCalendarHebrew, BsDateStruct } from '@whiteink/ngxb/datepicker';
import { BsDateTimeCalendar, toCalendar } from './calendars';
import type { BsDateTimeConfig } from './config';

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
  /** Whose months and years count. Default is that of the settings, or else the Gregorian. */
  calendar?: BsDateTimeCalendar;
}

/** Which days are off, instead of those of the settings. */
export interface BsBusinessOptions
  extends BsAddOptions, Pick<BsDateTimeConfig, 'weekendDays' | 'holidays'> {}

export interface BsWeekOptions extends BsAddOptions {
  /** 1 = Monday … 7 = Sunday. Default is that of the calendar. */
  firstDayOfWeek?: number;
  /**
   * How many of its days week 1 has in the new year, at least. Default is 4 where weeks begin on
   * Monday, as in ISO 8601, and 1 elsewhere.
   */
  minimalDays?: number;
}

export interface BsNameOptions extends BsAddOptions {
  /** Default `'long'`. */
  style?: 'long' | 'short' | 'narrow';
  /** Default is the `locale` of the app. */
  locale?: string;
}

/** The number of a week, and the year that it counts in: 1 January can be in week 53 of the last. */
export interface BsWeek {
  year: number;
  week: number;
}

export type BsTimeUnit =
  'year' | 'quarter' | 'month' | 'week' | 'day' | 'hour' | 'minute' | 'second' | 'millisecond';

export type BsDateUnit = 'year' | 'quarter' | 'month' | 'week' | 'day';

const EPOCH = toCalendar().toJulianDay({ year: 1970, month: 1, day: 1 });
/** The one before 1970. */
const MONDAY = EPOCH - 3;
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

const weekdayOf = (day: number) => (((day % 7) + 7) % 7) + 1;
const quarterOf = (month: number) => Math.min(4, Math.ceil(month / 3));

function lengthOfYear(system: BsCalendar, year: number): number {
  const [start, end] = [year, year + 1].map((it) =>
    system.toJulianDay({ year: it, month: 1, day: 1 }),
  );
  return end - start;
}

function startOfWeek(system: BsCalendar, day: number, options: BsWeekOptions): number {
  const first = options.firstDayOfWeek ?? system.getFirstDayOfWeek();
  return day - ((weekdayOf(day) - first + 7) % 7);
}

/** The first day of week 1, which can be in the year before. */
function firstWeek(system: BsCalendar, year: number, options: BsWeekOptions): number {
  const first = options.firstDayOfWeek ?? system.getFirstDayOfWeek();
  const { minimalDays = first === 1 ? 4 : 1 } = options;
  const newYear = system.toJulianDay({ year, month: 1, day: 1 });
  const start = startOfWeek(system, newYear, options);
  return start + 7 - newYear >= minimalDays ? start : start + 7;
}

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
      quarter: [3 * amount, 'm'] as const,
      month: [amount, 'm'] as const,
      week: [7 * amount, 'd'] as const,
      day: [amount, 'd'] as const,
    }[unit as 'day'];
    const next = system.toJulianDay(system.getNext(system.fromJulianDay(day), period, count));
    return new Date(ɵwallToMs((next - EPOCH) * ɵDAY + time, zone));
  }

  /**
   * How many whole units it is from one to the other, and less than 0 if that is back. Of a
   * birthday until now, `'year'` is the age. From 23:00 to 1:00 it is no whole day.
   */
  diff(
    from: BsDateTimeInput,
    to: BsDateTimeInput,
    unit: BsTimeUnit,
    options: BsAddOptions = {},
  ): number {
    const zone = this.zone(options);
    const [start, end] = [this.toMs(from, zone), this.toMs(to, zone)];
    const size = EXACT[unit];
    // Adding 0 makes 0 of -0.
    if (size) return Math.trunc((end - start) / size) + 0;
    const { system, date } = this.find(start, options);
    const year = lengthOfYear(system, date.year);
    const days = {
      year,
      quarter: (3 * year) / system.getMonths(date.year),
      month: year / system.getMonths(date.year),
      week: 7,
      day: 1,
    }[unit as BsDateUnit];
    const step = end < start ? -1 : 1;
    const isOver = (count: number) =>
      step * (this.add(start, count, unit, options).getTime() - end) > 0;
    // Years and months differ in length, so this is only near it.
    let count = Math.trunc((end - start) / ɵDAY / days);
    while (count && isOver(count)) count -= step;
    while (!isOver(count + step)) count += step;
    return count + 0;
  }

  /** The first moment of the year, quarter, month, week or day. */
  startOf(input: BsDateTimeInput, unit: BsDateUnit, options: BsWeekOptions = {}): Date {
    return this.edge(input, unit, options, 0);
  }

  /** The last millisecond of it. */
  endOf(input: BsDateTimeInput, unit: BsDateUnit, options: BsWeekOptions = {}): Date {
    return new Date(this.edge(input, unit, options, 1).getTime() - 1);
  }

  /** Whether it is today there. */
  isToday(input: BsDateTimeInput, options: BsZoneOptions = {}): boolean {
    return this.isSameDay(input, new Date(), options);
  }

  /** 1 = Monday … 7 = Sunday, in every calendar. */
  getWeekday(input: BsDateTimeInput, options: BsZoneOptions = {}): number {
    return weekdayOf(this.find(input, options).day);
  }

  /** Such as `Sunday`. */
  getWeekdayName(input: BsDateTimeInput, options: BsNameOptions = {}): string {
    return this.nameDay(this.find(input, options).day, options);
  }

  /** All seven, from the first day of the week on. For the head of a table, or a list. */
  getWeekdayNames(options: BsNameOptions & Pick<BsWeekOptions, 'firstDayOfWeek'> = {}): string[] {
    const first = options.firstDayOfWeek ?? this.system(options).getFirstDayOfWeek();
    return Array.from({ length: 7 }, (_, i) => this.nameDay(MONDAY + first - 1 + i, options));
  }

  /** Such as `December`. */
  getMonthName(input: BsDateTimeInput, options: BsNameOptions = {}): string {
    const { system, date } = this.find(input, options);
    return this.nameMonth(system, date.year, date.month, options);
  }

  /** All of a year. A Hebrew one can have 13. Default is this year. */
  getMonthNames(options: BsNameOptions & { year?: number } = {}): string[] {
    const system = this.system(options);
    const year = options.year ?? this.find(new Date(), options).date.year;
    return Array.from({ length: system.getMonths(year) }, (_, i) =>
      this.nameMonth(system, year, i + 1, options),
    );
  }

  /** The ISO week, unless the calendar or the options begin weeks on another day than Monday. */
  getWeek(input: BsDateTimeInput, options: BsWeekOptions = {}): BsWeek {
    const { system, day, date } = this.find(input, options);
    let { year } = date;
    if (day < firstWeek(system, year, options)) year--;
    else if (day >= firstWeek(system, year + 1, options)) year++;
    return {
      year,
      week: (startOfWeek(system, day, options) - firstWeek(system, year, options)) / 7 + 1,
    };
  }

  /** 52 or 53, of the year that the week of this day counts in. Fewer in calendars of the moon. */
  getWeeksInYear(input: BsDateTimeInput, options: BsWeekOptions = {}): number {
    const { year } = this.getWeek(input, options);
    const [start, end] = [year, year + 1].map((it) => firstWeek(this.system(options), it, options));
    return (end - start) / 7;
  }

  /** 1 to 4. The 13th month of a Hebrew leap year is in the last. */
  getQuarter(input: BsDateTimeInput, options: BsAddOptions = {}): number {
    return quarterOf(this.find(input, options).date.month);
  }

  /** From 1 on. */
  getDayOfYear(input: BsDateTimeInput, options: BsAddOptions = {}): number {
    const { system, day, date } = this.find(input, options);
    return day - system.toJulianDay({ year: date.year, month: 1, day: 1 }) + 1;
  }

  getDaysInMonth(input: BsDateTimeInput, options: BsAddOptions = {}): number {
    const { system, date } = this.find(input, options);
    return system.getDaysInMonth(date.year, date.month);
  }

  getDaysInYear(input: BsDateTimeInput, options: BsAddOptions = {}): number {
    const { system, date } = this.find(input, options);
    return lengthOfYear(system, date.year);
  }

  /** Whether the year has a day more than others, or a month in the Hebrew calendar. */
  isLeapYear(input: BsDateTimeInput, options: BsAddOptions = {}): boolean {
    const { system, date } = this.find(input, options);
    const days = lengthOfYear(system, date.year);
    return days > 365 || (days === 355 && !(system instanceof BsCalendarHebrew));
  }

  /**
   * Whether most people have it off: Saturday and Sunday, or Friday in the Jalali and Hijri
   * calendars, and Friday and Saturday in the Hebrew one. Countries differ, so `weekendDays` here or
   * in the settings can say which, with 1 = Monday.
   */
  isWeekend(
    input: BsDateTimeInput,
    options: BsAddOptions & { weekendDays?: readonly number[] } = {},
  ): boolean {
    const { system, day } = this.find(input, options);
    return this.weekend(system, options).includes(weekdayOf(day));
  }

  /** Whether it is neither a weekend nor one of the `holidays`, here or in the settings. */
  isBusinessDay(input: BsDateTimeInput, options: BsBusinessOptions = {}): boolean {
    const { system, day } = this.find(input, options);
    return this.worksOn(system, options)(day);
  }

  /** So many business days later, or before with a negative amount, at the same time on the clock. */
  addBusinessDays(input: BsDateTimeInput, amount: number, options: BsBusinessOptions = {}): Date {
    if (!Number.isSafeInteger(amount)) {
      throw new RangeError(`BsDateTimeService: ${amount} is not a whole number of days.`);
    }
    const zone = this.zone(options);
    const ms = this.toMs(input, zone);
    if (!amount) return new Date(ms);
    const works = this.worksOn(this.system(options), options);
    const { day, time } = this.wall(ms, zone);
    const step = Math.sign(amount);
    let to = day;
    for (let left = Math.abs(amount), off = 0; left;) {
      to += step;
      if (works(to)) [left, off] = [left - 1, 0];
      else if (++off > 366) throw new RangeError('BsDateTimeService: every day is off.');
    }
    return new Date(ɵwallToMs((to - EPOCH) * ɵDAY + time, zone));
  }

  /**
   * How many business days there are from one day to another. The first day counts, and the last one
   * does not, as with nights in a hotel. Negative if the second one is earlier.
   */
  businessDaysBetween(
    from: BsDateTimeInput,
    to: BsDateTimeInput,
    options: BsBusinessOptions = {},
  ): number {
    const [a, b] = [from, to].map((input) => this.find(input, options).day);
    const works = this.worksOn(this.system(options), options);
    let count = 0;
    for (let day = Math.min(a, b); day < Math.max(a, b); day++) if (works(day)) count++;
    return a > b ? -count : count;
  }

  private weekend(system: BsCalendar, { weekendDays }: BsBusinessOptions): readonly number[] {
    return weekendDays ?? this.config.weekendDays ?? ɵweekendOf(system.getFirstDayOfWeek());
  }

  private worksOn(system: BsCalendar, options: BsBusinessOptions): (day: number) => boolean {
    const weekend = this.weekend(system, options);
    const holidays = options.holidays ?? this.config.holidays ?? [];
    let isHoliday: (day: string) => boolean;
    if (typeof holidays === 'function') isHoliday = holidays;
    else {
      // One that is written in another way would never be found.
      const wrong = holidays.find((day) => !/^\d{4}-\d\d-\d\d$/.test(day));
      if (wrong !== undefined) {
        throw new RangeError(`BsDateTimeService: holiday "${wrong}" is not like 2026-12-25.`);
      }
      const all = new Set(holidays);
      isHoliday = (day) => all.has(day);
    }
    return (day) =>
      !weekend.includes(weekdayOf(day)) &&
      !isHoliday(new Date((day - EPOCH) * ɵDAY).toISOString().slice(0, 10));
  }

  private system({ calendar }: BsAddOptions): BsCalendar {
    return toCalendar(calendar ?? this.config.calendar);
  }

  /** The day that the calendar on the wall shows there. */
  private find(input: BsDateTimeInput, options: BsAddOptions) {
    const zone = this.zone(options);
    const system = this.system(options);
    const { day } = this.wall(this.toMs(input, zone), zone);
    return { zone, system, day, date: system.fromJulianDay(day) };
  }

  /** The start of the unit that is `later` units after this one. */
  private edge(
    input: BsDateTimeInput,
    unit: BsDateUnit,
    options: BsWeekOptions,
    later: 0 | 1,
  ): Date {
    const { zone, system, day, date } = this.find(input, options);
    const { year } = date;
    const firstOf = (month: number) =>
      month > system.getMonths(year)
        ? system.toJulianDay({ year: year + 1, month: 1, day: 1 })
        : system.toJulianDay({ year, month, day: 1 });
    const quarter = quarterOf(date.month);
    const start = {
      year: () => system.toJulianDay({ year: year + later, month: 1, day: 1 }),
      quarter: () => firstOf(later && quarter === 4 ? Infinity : 3 * (quarter - 1 + later) + 1),
      month: () => firstOf(date.month + later),
      week: () => startOfWeek(system, day, options) + 7 * later,
      day: () => day + later,
    }[unit]();
    return new Date(ɵwallToMs((start - EPOCH) * ɵDAY, zone));
  }

  private nameDay(day: number, { locale, style = 'long' }: BsNameOptions): string {
    return this.format((day - EPOCH) * ɵDAY, { locale, weekday: style, useUtc: true });
  }

  private nameMonth(
    system: BsCalendar,
    year: number,
    month: number,
    { locale, style = 'long' }: BsNameOptions,
  ): string {
    // The middle of it, since Intl can be a day or two away from a Hijri calendar with an offset.
    const day = system.toJulianDay({ year, month, day: 15 });
    const options = { locale, calendar: system, month: style, useUtc: true };
    return this.format((day - EPOCH) * ɵDAY, options);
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
