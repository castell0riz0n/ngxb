/** A length of time: in milliseconds, or in parts such as `{ minutes: 2, seconds: 30 }`. */
export type BsCountdownDuration =
  | number
  | {
      days?: number;
      hours?: number;
      minutes?: number;
      seconds?: number;
      milliseconds?: number;
    };

/**
 * A moment: a `Date`, milliseconds since 1970, `{ unix: seconds }`, or a text such as
 * `2026-12-31T23:59:59Z`. A text without `Z` or `+03:30` is what a clock on the wall shows.
 */
export type BsCountdownUntil = Date | number | { unix: number } | string;

/** Reads a text that the library cannot. Gives a moment, or `null` for the library to try. */
export type BsCountdownParser = (text: string, timezone?: string) => BsCountdownUntil | null;

export interface BsCountdownParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  milliseconds: number;
}

/** `normal` until the first threshold. */
export type BsCountdownLevel = 'normal' | 'warning' | 'danger';
/** What is left, in milliseconds, or as a part of the whole. */
export type BsCountdownAt = number | `${number}%`;

export interface BsCountdownThreshold {
  at: BsCountdownAt;
  /** Without one, the last of several is `danger`, and the others are `warning`. */
  level?: BsCountdownLevel;
}

export type BsCountdownThresholds =
  | readonly (BsCountdownAt | BsCountdownThreshold)[]
  | { warning?: BsCountdownAt; danger?: BsCountdownAt };

/** A threshold in milliseconds. */
export interface Mark {
  at: number;
  level: BsCountdownLevel;
}

export const SECOND = 1000;
export const MINUTE = 60 * SECOND;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

export function durationToMs(duration: BsCountdownDuration): number {
  const ms =
    typeof duration === 'number'
      ? duration
      : (duration.days ?? 0) * DAY +
        (duration.hours ?? 0) * HOUR +
        (duration.minutes ?? 0) * MINUTE +
        (duration.seconds ?? 0) * SECOND +
        (duration.milliseconds ?? 0);
  if (!Number.isFinite(ms)) throw new RangeError('A countdown needs a duration that is a number.');
  return Math.max(0, ms);
}

const DATE_TIME =
  /^(\d{4})[-/](\d\d?)[-/](\d\d?)(?:[T ]+(\d\d?):(\d\d)(?::(\d\d)(?:[.,](\d{1,9}))?)?\s*(Z|[+-]\d\d(?::?\d\d)?)?)?$/i;

/** In milliseconds since 1970. */
export function untilToMs(
  until: BsCountdownUntil,
  timezone?: string,
  parse?: BsCountdownParser,
): number {
  let value: BsCountdownUntil = until;
  if (typeof value === 'string') value = parse?.(value, timezone) ?? value;
  const ms =
    typeof value === 'string'
      ? textToMs(value.trim(), timezone)
      : typeof value === 'number'
        ? value
        : value instanceof Date
          ? value.getTime()
          : value.unix * SECOND;
  if (!Number.isFinite(ms)) throw new RangeError(`A countdown cannot read "${until}".`);
  return ms;
}

function textToMs(text: string, timezone?: string): number {
  const found = DATE_TIME.exec(text);
  if (!found) return NaN;
  const [year, month, day, hour, minute, second] = found.slice(1, 7).map((part) => +(part ?? 0));
  const ms = Math.floor(+`0.${found[7] ?? 0}` * SECOND);
  // At midnight, 24:00 is the end of the day.
  const wall = Date.UTC(year, month - 1, day, hour, minute, second, ms);
  const isDay = new Date(Date.UTC(year, month - 1, day)).getUTCDate() === day;
  if (!isDay || month < 1 || month > 12 || minute > 59 || second > 59) return NaN;
  if (hour > 23 && (hour > 24 || minute || second || ms)) return NaN;
  const zone = found[8];
  if (!zone) return wallToMs(wall, timezone);
  if (zone.toUpperCase() === 'Z') return wall;
  const digits = zone.replace(/\D/g, '').padEnd(4, '0');
  const offset = +digits.slice(0, 2) * HOUR + +digits.slice(2) * MINUTE;
  return zone.startsWith('-') ? wall + offset : wall - offset;
}

/**
 * The moment at which clocks show this, written as if it was UTC. When clocks go back, a time comes
 * twice, and the first one counts. One that is left out when they go forward is as much later, as
 * with `Date`.
 */
export function wallToMs(wall: number, timezone?: string): number {
  // More than a day away from any change of the clocks here, but never past two of them.
  const before = wall - offsetAt(wall - DAY, timezone);
  const after = wall - offsetAt(wall + DAY, timezone);
  const isShown = (ms: number) => ms + offsetAt(ms, timezone) === wall;
  return isShown(before) || !isShown(after) ? before : after;
}

const zones = new Map<string, Intl.DateTimeFormat>();

/** How far clocks are ahead of UTC. */
function offsetAt(ms: number, timezone?: string): number {
  if (!timezone) return -new Date(ms).getTimezoneOffset() * MINUTE;
  let format = zones.get(timezone);
  if (!format) {
    format = new Intl.DateTimeFormat('en-US-u-ca-gregory-nu-latn', {
      timeZone: timezone,
      hourCycle: 'h23',
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      second: 'numeric',
    });
    zones.set(timezone, format);
  }
  const parts = Object.fromEntries(
    format.formatToParts(ms).map(({ type, value }) => [type, +value]),
  );
  const { year, month, day, hour, minute, second } = parts;
  const shown = Date.UTC(year, month - 1, day, hour, minute, second);
  return shown - Math.floor(ms / SECOND) * SECOND;
}

/** Up, so that a second is over before it is gone, and 0 is only shown at the end. */
export const roundUp = (ms: number, unit: number) => Math.ceil(ms / unit) * unit;

export function toParts(ms: number): BsCountdownParts {
  return {
    days: Math.floor(ms / DAY),
    hours: Math.floor(ms / HOUR) % 24,
    minutes: Math.floor(ms / MINUTE) % 60,
    seconds: Math.floor(ms / SECOND) % 60,
    milliseconds: Math.floor(ms % SECOND),
  };
}

/** The latest one first, as they are reached. */
export function toMarks(thresholds: BsCountdownThresholds, whole: number): Mark[] {
  const list = isList(thresholds)
    ? thresholds.map((item) => (typeof item === 'object' ? item : { at: item }))
    : (['warning', 'danger'] as const).flatMap((level) => {
        const at = thresholds[level];
        return at === undefined ? [] : [{ at, level }];
      });
  return list
    .map(({ at, level }: BsCountdownThreshold) => ({
      at: typeof at === 'number' ? at : (parseFloat(at) / 100) * whole,
      level,
    }))
    .filter(({ at }) => at > 0)
    .sort((a, b) => b.at - a.at)
    .map(({ at, level }, index, { length }) => ({
      at,
      level: level ?? (length > 1 && index === length - 1 ? 'danger' : 'warning'),
    }));
}

const isList = (
  thresholds: BsCountdownThresholds,
): thresholds is readonly (BsCountdownAt | BsCountdownThreshold)[] => Array.isArray(thresholds);

const TOKENS = /\[([^\]]*)\]|D+|H+|m+|s+|S+/g;
const UNITS: Record<string, number> = { D: DAY, H: HOUR, m: MINUTE, s: SECOND };

/**
 * Writes `DD:HH:mm:ss`, `mm:ss.S` and the like. The largest unit takes what is above it, so that
 * two days are `48:00:00`. What is in `[ ]` stays as it is.
 */
export function formatTokens(
  ms: number,
  format: string,
  write: (value: number, digits: number) => string,
): string {
  const letters = [...format.matchAll(TOKENS)].map(([token]) => token).filter((t) => t[0] !== '[');
  if (!letters.length) return format;
  const fraction = Math.max(0, ...letters.filter((t) => t[0] === 'S').map((t) => t.length));
  const sizes = letters.flatMap((token) => UNITS[token[0]] ?? []);
  const smallest = fraction ? 10 ** (3 - Math.min(fraction, 3)) : Math.min(...sizes);
  // Of minutes alone, one that has begun counts. Hidden seconds are just left out.
  const left = roundUp(ms, Math.min(smallest, SECOND));
  const largest = Math.max(...sizes, 0);
  return format.replace(TOKENS, (token, text?: string) => {
    if (text !== undefined) return text;
    if (token[0] === 'S') {
      const digits = Math.min(token.length, 3);
      return write(Math.floor((left % SECOND) / 10 ** (3 - digits)), digits);
    }
    const unit = UNITS[token[0]];
    const above = { [DAY]: Infinity, [HOUR]: 24, [MINUTE]: 60, [SECOND]: 60 }[unit]!;
    const value = Math.floor(left / unit);
    return write(unit === largest ? value : value % above, token.length);
  });
}

const NAMES = [
  ['day', DAY],
  ['hour', HOUR],
  ['minute', MINUTE],
  ['second', SECOND],
] as const;

/** In words, such as `2d 4h 15m`, or `2 days 4 hours`: the largest units that are not nothing. */
export function formatWords(
  ms: number,
  count: number,
  write: (value: number, unit: (typeof NAMES)[number][0]) => string,
): string {
  const parts = toParts(roundUp(ms, SECOND));
  const values = [parts.days, parts.hours, parts.minutes, parts.seconds];
  const from = Math.max(
    0,
    values.findIndex((value) => value),
  );
  const isNothing = values.every((value) => !value);
  if (isNothing) return write(0, 'second');
  return NAMES.slice(from, from + count)
    .flatMap(([name], index) => {
      const value = values[from + index];
      return value ? [write(value, name)] : [];
    })
    .join(' ');
}
