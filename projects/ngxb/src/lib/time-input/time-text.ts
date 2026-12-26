import { ɵtoPlainDigits } from '@whiteink/ngxb';

/** `'h23'` writes 21:30, `'h12'` writes 9:30 PM. */
export type BsHourCycle = 'h12' | 'h23';

export const LAST_MINUTE = 24 * 60 - 1;

/** Marks that only tell the direction. */
const DIRECTION = /[\u200e\u200f\u061c\u202a-\u202e\u2066-\u2069]/g;

/** The minutes since midnight of `'09:30'`, also with seconds as many servers write it. */
export function toMinutes(value: string | null | undefined): number | null {
  const [, hours, minutes] = /^(\d{2}):(\d{2})(?::|$)/.exec(value ?? '') ?? [];
  const all = Number(hours) * 60 + Number(minutes);
  return Number(minutes) < 60 && all <= LAST_MINUTE ? all : null;
}

export function toValue(minutes: number): string {
  const two = (part: number) => String(Math.floor(part)).padStart(2, '0');
  return `${two(minutes / 60)}:${two(minutes % 60)}`;
}

/** Writes and reads a time as a language does. Times are minutes since midnight. */
export class TimeText {
  private readonly intl: Intl.DateTimeFormat;
  /** What the language writes for before and after noon. */
  private readonly halves: readonly [string, string];

  constructor(locale: string, hourCycle?: BsHourCycle) {
    const time = { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' } as const;
    const intl = new Intl.DateTimeFormat(locale, { ...time, hourCycle });
    // Browsers do not agree on whether 9:30 begins with a zero then.
    const isLong = !intl.resolvedOptions().hour12;
    this.intl = isLong
      ? new Intl.DateTimeFormat(locale, { ...time, hour: '2-digit', hourCycle: 'h23' })
      : intl;
    const names = new Intl.DateTimeFormat(locale, { ...time, hourCycle: 'h12' });
    const half = (hour: number) =>
      names.formatToParts(hour * 3_600_000).find(({ type }) => type === 'dayPeriod')?.value ?? '';
    this.halves = [plain(half(9)), plain(half(21))];
  }

  write(minutes: number): string {
    // Some languages have a narrow space there, which nobody can type.
    return this.intl.format(minutes * 60_000).replace(/\s/g, ' ');
  }

  /** Reads `9`, `930`, `9:30`, `21.30`, `9h30` and `9:30 pm`, with the digits of any language. */
  read(text: string): number | null {
    const words = plain(ɵtoPlainDigits(text));
    const [, before, digits, after] = /^(\D*?)\s*(\d.*?)\s*([^\d]*)$/.exec(words) ?? [];
    if (!digits) return null;
    const [, hour, minute = '0'] =
      /^(\d{1,2})(?:\s*[:h٫,]\s*(\d{2})|(\d{2}))?$/.exec(digits)?.filter((part) => part) ?? [];
    if (!hour || Number(minute) > 59) return null;
    const half = this.half(before || after);
    let hours = Number(hour);
    if (half === null || hours > 23) return null;
    if (half !== undefined) {
      if (hours < 1 || hours > 12) return null;
      hours = (hours % 12) + half * 12;
    }
    return hours * 60 + Number(minute);
  }

  /** 0 before noon, 1 after it, undefined when nothing is said, null for another word. */
  private half(word: string): 0 | 1 | undefined | null {
    // `9:` and `9h` are on the way to more, or all there is.
    if (!word || /^[:h٫,]$/.test(word)) return undefined;
    if (word === this.halves[0] || word === 'am' || word === 'a') return 0;
    if (word === this.halves[1] || word === 'pm' || word === 'p') return 1;
    return null;
  }
}

/** `9.30` becomes `9:30` and `p.m.` becomes `pm`. */
const plain = (text: string) =>
  text
    .replace(DIRECTION, '')
    .toLowerCase()
    .replace(/(\d)\.(?=\d)/g, '$1:')
    .replace(/\./g, '')
    .replace(/(\p{L})\s+(?=\p{L})/gu, '$1')
    .replace(/\s+/g, ' ')
    .trim();
