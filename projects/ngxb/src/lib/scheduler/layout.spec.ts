import {
  BsCalendarGregorian,
  BsCalendarHebrew,
  BsCalendarHijri,
  BsCalendarJalali,
  ɵbuildMonth,
} from '@whiteink/ngxb/datepicker';
import { DAY, layBars, layBlocks, snap, toDate, toStamp } from './layout';
import type { BsSchedulerPlaced } from './model';

const at = (day: number, hour = 0, minute = 0) => new Date(2026, 11, day, hour, minute);
const place = (id: string, start: Date, end: Date, resourceId?: string): BsSchedulerPlaced => ({
  event: { id, title: id, start, end },
  start: toStamp(start),
  end: toStamp(end),
  resourceId,
});
const days = (first: number, count: number) =>
  Array.from({ length: count }, (_, i) => ({ jdn: toStamp(at(first + i)) / DAY }));
const short = (bars: ReturnType<typeof layBars>) =>
  bars.map(({ item, from, to, row }) => `${item.event.id} ${from}-${to} ${row}`);

describe('the layout of the scheduler', () => {
  it('goes from a date to minutes and back, on every day of the year', () => {
    for (let day = 1; day <= 365; day++) {
      const date = new Date(2026, 0, day, 13, 45);
      expect(toDate(toStamp(date))).toEqual(date);
      expect(toStamp(new Date(2026, 0, day + 1)) - toStamp(new Date(2026, 0, day))).toBe(DAY);
    }
  });

  it('snaps', () => {
    expect(snap(67, 15)).toBe(60);
    expect(snap(68, 15)).toBe(75);
  });

  it('puts bars into as few rows as possible, the longest first', () => {
    const items = [
      place('b', at(22), at(23)),
      place('a', at(21), at(24)),
      place('c', at(24), at(26)),
      place('d', at(23), at(24)),
    ];
    expect(short(layBars(items, days(21, 7)))).toEqual([
      'a 0-2 0',
      'b 1-1 1',
      'd 2-2 1',
      'c 3-4 0',
    ]);
  });

  it('knows where a bar goes on in another week', () => {
    const [bar] = layBars([place('a', at(19), at(30))], days(21, 7));
    expect(bar).toMatchObject({ from: 0, to: 6, isStart: false, isEnd: false });
  });

  it('ends on the day before, if it ends at midnight', () => {
    const [bar] = layBars([place('a', at(21, 20), at(22))], days(21, 7));
    expect(bar).toMatchObject({ from: 0, to: 0, isEnd: true });
  });

  it('puts events at the same time side by side', () => {
    const items = [
      place('a', at(21, 9), at(21, 11)),
      place('b', at(21, 10), at(21, 12)),
      place('c', at(21, 11), at(21, 12)),
      place('d', at(21, 12), at(21, 13)),
    ];
    const blocks = layBlocks(items, days(21, 1), 0, DAY);
    expect(blocks.map(({ item, lane, lanes }) => [item.event.id, lane, lanes])).toEqual([
      ['a', 0, 2],
      ['b', 1, 2],
      ['c', 0, 2],
      ['d', 0, 1],
    ]);
  });

  it('cuts events at midnight and at the hours shown', () => {
    const night = place('a', at(21, 22), at(22, 2));
    const blocks = layBlocks([night], days(21, 2), 0, DAY);
    expect(blocks.map(({ column, isStart, isEnd }) => [column, isStart, isEnd])).toEqual([
      [0, true, false],
      [1, false, true],
    ]);
    expect(layBlocks([night], days(21, 2), 8 * 60, 18 * 60)).toEqual([]);
  });

  it('keeps to the columns of resources', () => {
    const jdn = toStamp(at(21)) / DAY;
    const columns = ['x', 'y'].map((resourceId) => ({ jdn, resourceId }));
    const item = place('a', at(21, 9), at(21, 10), 'y');
    expect(layBlocks([item], columns, 0, DAY).map(({ column }) => column)).toEqual([1]);
    expect(short(layBars([item], columns))).toEqual(['a 1-1 0']);
  });

  // A day in the middle of each: 25 December 2026, and a Hebrew year with thirteen months.
  it.each([
    [new BsCalendarGregorian(), 2026, 12, 25],
    [new BsCalendarJalali(), 1405, 10, 4],
    [new BsCalendarHijri(), 1448, 7, 15],
    [new BsCalendarHebrew(), 5787, 7, 10],
  ])('covers a whole month of each calendar', (calendar, year, month, day) => {
    const { weeks } = ɵbuildMonth(calendar, year, month, calendar.getFirstDayOfWeek());
    const jdn = calendar.toJulianDay({ year, month, day });
    const start = calendar.toJulianDay({ year, month, day: 1 });
    const event = { id: 1, title: 'All', start: new Date(), end: new Date() };
    const length = calendar.getDaysInMonth(year, month);
    const all = { event, start: start * DAY, end: (start + length) * DAY };
    const bars = weeks.map((week) => layBars([all], week)[0]);
    expect(bars.reduce((sum, { from, to }) => sum + to - from + 1, 0)).toBe(length);
    expect(weeks.flat().some((cell) => cell.jdn === jdn)).toBe(true);
    expect(calendar.fromJulianDay(jdn)).toEqual({ year, month, day });
  });
});
