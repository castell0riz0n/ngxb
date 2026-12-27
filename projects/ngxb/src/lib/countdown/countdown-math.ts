import {
  ɵDAY as DAY,
  ɵHOUR as HOUR,
  ɵMINUTE as MINUTE,
  ɵSECOND as SECOND,
  ɵtextToMs as textToMs,
} from '@whiteink/ngxb';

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
