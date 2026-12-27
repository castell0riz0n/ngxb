import { durationToMs, toMarks, untilToMs } from './countdown-math';
import {
  ɵDAY as DAY,
  ɵformatTokens as formatTokens,
  ɵformatWords as formatWords,
  ɵHOUR as HOUR,
  ɵMINUTE as MINUTE,
  ɵSECOND as SECOND,
  ɵtoParts as toParts,
} from '@whiteink/ngxb';

const iso = (...args: Parameters<typeof untilToMs>) => new Date(untilToMs(...args)).toISOString();
const plain = (value: number, digits: number) => `${value}`.padStart(digits, '0');

describe('durationToMs', () => {
  it('adds up the parts', () => {
    expect(durationToMs({ days: 1, hours: 2, minutes: 3, seconds: 4, milliseconds: 5 })).toBe(
      DAY + 2 * HOUR + 3 * MINUTE + 4 * SECOND + 5,
    );
    expect(durationToMs(1500)).toBe(1500);
    expect(durationToMs(-1)).toBe(0);
    expect(() => durationToMs(NaN)).toThrow(RangeError);
  });
});

describe('untilToMs', () => {
  const moment = '2026-12-31T23:59:59.000Z';

  it('reads every kind of moment', () => {
    const ms = Date.parse(moment);
    expect(iso(new Date(ms))).toBe(moment);
    expect(iso(ms)).toBe(moment);
    expect(iso({ unix: ms / 1000 })).toBe(moment);
    expect(iso('2026-12-31T23:59:59Z')).toBe(moment);
    expect(iso('2027-01-01T03:29:59+03:30')).toBe(moment);
    expect(iso('2026-12-31T18:59:59-0500')).toBe(moment);
    expect(iso('2026-12-31 23:59:59', 'UTC')).toBe(moment);
    expect(iso('2026/12/31 23:59:59', 'UTC')).toBe(moment);
    expect(iso('2026-12-31T23:59:59.25Z')).toBe('2026-12-31T23:59:59.250Z');
  });

  it('takes an offset in the text before the time zone', () => {
    expect(iso('2026-12-31T23:59:59Z', 'Asia/Tehran')).toBe(moment);
  });

  it.each([
    ['2026-07-01T12:00', 'Europe/Berlin', '2026-07-01T10:00'],
    ['2026-12-01T12:00', 'Europe/Berlin', '2026-12-01T11:00'],
    ['2026-07-01T12:00', 'America/New_York', '2026-07-01T16:00'],
    // Without summer time since 2022.
    ['2026-07-01T12:00', 'Asia/Tehran', '2026-07-01T08:30'],
    ['2021-07-01T12:00', 'Asia/Tehran', '2021-07-01T07:30'],
    ['2026-07-01', 'Asia/Tokyo', '2026-06-30T15:00'],
    ['2026-07-01T24:00', 'UTC', '2026-07-02T00:00'],
    ['2026-01-01T00:30', 'Pacific/Kiritimati', '2025-12-31T10:30'],
    // On 29 March, clocks go from 2 to 3. What is left out is an hour later.
    ['2026-03-29T01:59', 'Europe/Berlin', '2026-03-29T00:59'],
    ['2026-03-29T02:30', 'Europe/Berlin', '2026-03-29T01:30'],
    ['2026-03-29T03:00', 'Europe/Berlin', '2026-03-29T01:00'],
    // On 25 October, they go from 3 to 2. The first of both counts.
    ['2026-10-25T01:59', 'Europe/Berlin', '2026-10-24T23:59'],
    ['2026-10-25T02:30', 'Europe/Berlin', '2026-10-25T00:30'],
    ['2026-10-25T03:00', 'Europe/Berlin', '2026-10-25T02:00'],
    ['2026-03-08T02:30', 'America/New_York', '2026-03-08T07:30'],
    ['2026-11-01T01:30', 'America/New_York', '2026-11-01T05:30'],
  ])('%s in %s', (text, zone, expected) => {
    expect(iso(text, zone)).toBe(`${expected}:00.000Z`);
  });

  it('is the same as Date where the browser is', () => {
    for (let hour = 0; hour < 24 * 366; hour += 7) {
      const date = new Date(2026, 0, 1, hour, 30);
      const text = [date.getFullYear(), date.getMonth() + 1, date.getDate()].map((n) =>
        plain(n, 2),
      );
      const time = `${text.join('-')}T${plain(date.getHours(), 2)}:30`;
      const [y, m, d] = text.map(Number);
      expect(untilToMs(time)).toBe(new Date(y, m - 1, d, date.getHours(), 30).getTime());
    }
  });

  it('takes a parser for other texts, which may leave the time zone to the library', () => {
    const parse = (text: string) => {
      const found = /^(\d\d)\.(\d\d)\.(\d{4}) (.+)$/.exec(text);
      return found && `${found[3]}-${found[2]}-${found[1]}T${found[4]}`;
    };
    expect(iso('01.07.2026 12:00', 'Europe/Berlin', parse)).toBe('2026-07-01T10:00:00.000Z');
    expect(iso('2026-12-31T23:59:59Z', undefined, parse)).toBe(moment);
  });

  it.each(['', 'soon', '2026-02-30', '2026-13-01', '2026-01-01T25:00', '2026-01-01T12:60', '1:2'])(
    'does not guess: "%s"',
    (text) => expect(() => untilToMs(text, 'UTC')).toThrow(RangeError),
  );
  it('does not take what is no moment', () => {
    expect(() => untilToMs(new Date(NaN))).toThrow(RangeError);
    expect(() => untilToMs('2026-01-01', 'Mars/Base')).toThrow(RangeError);
  });
});

describe('formatTokens', () => {
  const left = 2 * DAY + 4 * HOUR + 5 * MINUTE + 6 * SECOND;
  it.each([
    [left, 'DD:HH:mm:ss', '02:04:05:06'],
    [left, 'D[d] H:mm', '2d 4:05'],
    [left, 'HH:mm:ss', '52:05:06'],
    [left, 'mm:ss', '3125:06'],
    [61_000, 'mm:ss', '01:01'],
    // A second has to be over before it is gone.
    [60_001, 'mm:ss', '01:01'],
    [1, 'mm:ss', '00:01'],
    [0, 'mm:ss', '00:00'],
    [59_999, 'mm:ss.S', '01:00.0'],
    [5_250, 'mm:ss.S', '00:05.3'],
    [5_250, 'ss.SSS', '05.250'],
    [5_250, 's.SS', '5.25'],
    [1000, 'soon', 'soon'.replace('s', '1')],
    [1000, '[Time]', '[Time]'],
  ])('%s as %s is %s', (ms, format, expected) => {
    expect(formatTokens(ms, format, plain)).toBe(expected);
  });
});

describe('formatWords', () => {
  const write = (value: number, unit: string) => `${value}${unit[0]}`;
  it.each([
    [2 * DAY + 4 * HOUR + 15 * MINUTE + 9 * SECOND, '2d 4h 15m'],
    [2 * DAY + 15 * MINUTE, '2d 15m'],
    [4 * HOUR + 9 * SECOND, '4h 9s'],
    [59_001, '1m'],
    [900, '1s'],
    [0, '0s'],
  ])('%s is %s', (ms, expected) => {
    expect(formatWords(ms, 3, write)).toBe(expected);
  });
});

describe('toMarks', () => {
  it('puts them in order, and the last one is the most urgent', () => {
    expect(toMarks([10_000, 60_000], 1)).toEqual([
      { at: 60_000, level: 'warning' },
      { at: 10_000, level: 'danger' },
    ]);
    expect(toMarks([10_000], 1)).toEqual([{ at: 10_000, level: 'warning' }]);
    expect(toMarks({ danger: '10%', warning: '25%' }, 1000)).toEqual([
      { at: 250, level: 'warning' },
      { at: 100, level: 'danger' },
    ]);
    expect(toMarks([{ at: '50%', level: 'normal' }, { at: 0 }], 1000)).toEqual([
      { at: 500, level: 'normal' },
    ]);
  });
});

it('toParts', () => {
  expect(toParts(DAY + 2 * HOUR + 3 * MINUTE + 4567)).toEqual({
    days: 1,
    hours: 2,
    minutes: 3,
    seconds: 4,
    milliseconds: 567,
  });
});
