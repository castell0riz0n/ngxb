export interface ɵTimeParts {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  milliseconds: number;
}

export const ɵSECOND = 1000;
export const ɵMINUTE = 60 * ɵSECOND;
export const ɵHOUR = 60 * ɵMINUTE;
export const ɵDAY = 24 * ɵHOUR;

/** The usual days off where a week starts on that day. 1 = Monday … 7 = Sunday. */
export function ɵweekendOf(firstDayOfWeek: number): number[] {
  if (firstDayOfWeek === 1) return [6, 7];
  if (firstDayOfWeek === 7) return [5, 6];
  return [((firstDayOfWeek + 5) % 7) + 1];
}

const DATE_TIME =
  /^(\d{4})[-/](\d\d?)[-/](\d\d?)(?:[T ]+(\d\d?):(\d\d)(?::(\d\d)(?:[.,](\d{1,9}))?)?\s*(Z|[+-]\d\d(?::?\d\d)?)?)?$/i;

/** Reads an ISO text. One without a zone is what clocks show in `timezone`, or here. */
export function ɵtextToMs(text: string, timezone?: string): number {
  const found = DATE_TIME.exec(text);
  if (!found) return NaN;
  const [year, month, day, hour, minute, second] = found.slice(1, 7).map((part) => +(part ?? 0));
  const ms = Math.floor(+`0.${found[7] ?? 0}` * ɵSECOND);
  // At midnight, 24:00 is the end of the day.
  const wall = Date.UTC(year, month - 1, day, hour, minute, second, ms);
  const isDay = new Date(Date.UTC(year, month - 1, day)).getUTCDate() === day;
  if (!isDay || month < 1 || month > 12 || minute > 59 || second > 59) return NaN;
  if (hour > 23 && (hour > 24 || minute || second || ms)) return NaN;
  const zone = found[8];
  if (!zone) return ɵwallToMs(wall, timezone);
  if (zone.toUpperCase() === 'Z') return wall;
  const digits = zone.replace(/\D/g, '').padEnd(4, '0');
  const offset = +digits.slice(0, 2) * ɵHOUR + +digits.slice(2) * ɵMINUTE;
  return zone.startsWith('-') ? wall + offset : wall - offset;
}

/**
 * The moment at which clocks show this, written as if it was UTC. When clocks go back, a time comes
 * twice, and the first one counts. One that is left out when they go forward is as much later, as
 * with `Date`.
 */
export function ɵwallToMs(wall: number, timezone?: string): number {
  // More than a day away from any change of the clocks here, but never past two of them.
  const before = wall - ɵoffsetAt(wall - ɵDAY, timezone);
  const after = wall - ɵoffsetAt(wall + ɵDAY, timezone);
  const isShown = (ms: number) => ms + ɵoffsetAt(ms, timezone) === wall;
  return isShown(before) || !isShown(after) ? before : after;
}

const zones = new Map<string, Intl.DateTimeFormat>();

/** How far clocks are ahead of UTC, in milliseconds. */
export function ɵoffsetAt(ms: number, timezone?: string): number {
  if (!timezone) return -new Date(ms).getTimezoneOffset() * ɵMINUTE;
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
  return shown - Math.floor(ms / ɵSECOND) * ɵSECOND;
}

/** Up, so that a second is over before it is gone, and 0 is only shown at the end. */
export const ɵroundUp = (ms: number, unit: number) => Math.ceil(ms / unit) * unit;

export function ɵtoParts(ms: number): ɵTimeParts {
  return {
    days: Math.floor(ms / ɵDAY),
    hours: Math.floor(ms / ɵHOUR) % 24,
    minutes: Math.floor(ms / ɵMINUTE) % 60,
    seconds: Math.floor(ms / ɵSECOND) % 60,
    milliseconds: Math.floor(ms % ɵSECOND),
  };
}

const TOKENS = /\[([^\]]*)\]|D+|H+|m+|s+|S+/g;
const UNITS: Record<string, number> = { D: ɵDAY, H: ɵHOUR, m: ɵMINUTE, s: ɵSECOND };

/**
 * Writes `DD:HH:mm:ss`, `mm:ss.S` and the like. The largest unit takes what is above it, so that
 * two days are `48:00:00`. What is in `[ ]` stays as it is.
 */
export function ɵformatTokens(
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
  const left = ɵroundUp(ms, Math.min(smallest, ɵSECOND));
  const largest = Math.max(...sizes, 0);
  return format.replace(TOKENS, (token, text?: string) => {
    if (text !== undefined) return text;
    if (token[0] === 'S') {
      const digits = Math.min(token.length, 3);
      return write(Math.floor((left % ɵSECOND) / 10 ** (3 - digits)), digits);
    }
    const unit = UNITS[token[0]];
    const above = { [ɵDAY]: Infinity, [ɵHOUR]: 24, [ɵMINUTE]: 60, [ɵSECOND]: 60 }[unit]!;
    const value = Math.floor(left / unit);
    return write(unit === largest ? value : value % above, token.length);
  });
}

const NAMES = [
  ['day', ɵDAY],
  ['hour', ɵHOUR],
  ['minute', ɵMINUTE],
  ['second', ɵSECOND],
] as const;

/** In words, such as `2d 4h 15m`, or `2 days 4 hours`: the largest units that are not nothing. */
export function ɵformatWords(
  ms: number,
  count: number,
  write: (value: number, unit: (typeof NAMES)[number][0]) => string,
): string {
  const parts = ɵtoParts(ɵroundUp(ms, ɵSECOND));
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
