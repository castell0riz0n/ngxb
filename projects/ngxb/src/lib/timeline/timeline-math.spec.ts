import {
  BsCalendar,
  BsCalendarGregorian,
  BsCalendarHebrew,
  BsCalendarHijri,
  BsCalendarJalali,
} from '@whiteink/ngxb/datepicker';
import {
  buildRange,
  connect,
  DAY,
  fromMinutes,
  place,
  slotMinutes,
  snap,
  stack,
  toMinutes,
  weekendOf,
} from './timeline-math';

const calendars: [string, BsCalendar][] = [
  ['Gregorian', new BsCalendarGregorian()],
  ['Jalali', new BsCalendarJalali()],
  ['Hijri', new BsCalendarHijri()],
  ['Hebrew', new BsCalendarHebrew()],
];
/** 2026-12-26, a Saturday. */
const DAY_ONE = toMinutes(new Date(2026, 11, 26)) / DAY;

describe('minutes', () => {
  it('go to a date and back, also at night', () => {
    const date = new Date(2026, 11, 26, 23, 30);
    expect(fromMinutes(toMinutes(date))).toEqual(date);
    expect(fromMinutes(toMinutes(date) + 60)).toEqual(new Date(2026, 11, 27, 0, 30));
  });

  it('snap to the step of the scale', () => {
    expect(slotMinutes('2h')).toBe(120);
    expect(slotMinutes('12h')).toBe(720);
    expect(slotMinutes('day')).toBe(DAY);
    expect(slotMinutes('month-grid')).toBe(DAY);
    expect(snap(170, 120)).toBe(120);
    expect(snap(190, 120)).toBe(240);
  });
});

describe('buildRange', () => {
  for (const [name, calendar] of calendars) {
    it(`shows whole months of the ${name} calendar`, () => {
      const today = calendar.fromJulianDay(DAY_ONE);
      const range = buildRange(calendar, DAY_ONE, 'month-grid', 7, 2, [6, 7]);
      const next = calendar.getNext({ ...today, day: 1 }, 'm');
      const length =
        calendar.getDaysInMonth(today.year, today.month) +
        calendar.getDaysInMonth(next.year, next.month);

      expect(range.groups.map((group) => group.date)).toEqual([{ ...today, day: 1 }, next]);
      expect(range.start).toBe(calendar.toJulianDay({ ...today, day: 1 }) * DAY);
      expect(range.slots.length).toBe(length);
      expect(range.end - range.start).toBe(length * DAY);
      expect(range.groups[1].jdn).toBe(calendar.toJulianDay(next));
    });

    it(`cuts the days of the ${name} calendar into hours`, () => {
      const range = buildRange(calendar, DAY_ONE, '6h', 3, 1, [6, 7]);
      expect(range.slots.length).toBe(12);
      expect(range.slots[5] - range.slots[4]).toBe(360);
      expect(range.groups.map((group) => group.span)).toEqual([4, 4, 4]);
      expect(range.groups[2].date).toEqual(calendar.fromJulianDay(DAY_ONE + 2));
      // Saturday and Sunday.
      expect(range.weekends).toEqual([
        { at: 0, span: 4 },
        { at: 4, span: 4 },
      ]);
    });
  }

  it('has one row of days where a column is a day', () => {
    const range = buildRange(new BsCalendarGregorian(), DAY_ONE, 'day', 14, 1, [5]);
    expect(range.groups).toEqual([]);
    expect(range.slots.length).toBe(14);
    // The two Fridays.
    expect(range.weekends.map(({ at }) => at)).toEqual([6, 13]);
  });

  it('knows the days off from the first day of the week', () => {
    expect(weekendOf(1)).toEqual([6, 7]);
    expect(weekendOf(6)).toEqual([5]);
    expect(weekendOf(7)).toEqual([5, 6]);
  });
});

describe('connect', () => {
  it('goes straight over where there is room, in both directions', () => {
    expect(connect([10, 5], [50, 25], 1, 9)).toEqual([
      [10, 5],
      [18, 5],
      [18, 25],
      [50, 25],
    ]);
    expect(connect([50, 5], [10, 25], -1, 9)[1]).toEqual([42, 5]);
  });

  it('goes around where the other one begins too early', () => {
    expect(connect([50, 5], [50, 25], 1, 9)).toEqual([
      [50, 5],
      [58, 5],
      [58, 15],
      [42, 15],
      [42, 25],
      [50, 25],
    ]);
    expect(connect([50, 5], [50, 5], 1, 9)[2]).toEqual([58, 14]);
  });
});

describe('place and stack', () => {
  it('stays inside the range', () => {
    const range = { start: 100, end: 200 };
    expect(place(150, range)).toBe(0.5);
    expect(place(50, range)).toBe(0);
    expect(place(250, range)).toBe(1);
  });

  it('puts items at the same time below each other', () => {
    const items = [
      { start: 0, end: 10 },
      { start: 5, end: 15 },
      { start: 10, end: 20 },
      { start: 12, end: 12 },
    ];
    expect(stack(items)).toEqual([0, 1, 0, 2]);
  });
});
