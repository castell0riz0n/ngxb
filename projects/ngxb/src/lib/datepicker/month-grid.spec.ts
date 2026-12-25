import { BsCalendarHebrew } from './calendars/hebrew';
import { BsCalendarJalali } from './calendars/jalali';
import { buildMonth } from './month-grid';

describe('buildMonth', () => {
  it('starts the first row with days of the previous month', () => {
    const grid = buildMonth(new BsCalendarJalali(), 1405, 10, 6);
    expect(grid.weekdays).toEqual([6, 7, 1, 2, 3, 4, 5]);
    expect(grid.weeks[0].map((cell) => cell.month)).toEqual([
      ...['prev', 'prev', 'prev'],
      ...['current', 'current', 'current', 'current'],
    ]);
    expect(grid.weeks[0][3]).toEqual({
      jdn: 2461397,
      date: { year: 1405, month: 10, day: 1 },
      month: 'current',
    });
  });

  it('builds only the weeks the month needs, each with seven days in order', () => {
    const { weeks } = buildMonth(new BsCalendarJalali(), 1405, 10, 6);
    expect(weeks.length).toBe(5);
    expect(weeks.every((week) => week.length === 7)).toBe(true);
    const days = weeks.flat().map((cell) => cell.jdn);
    expect(days).toEqual(days.map((_, i) => days[0] + i));
  });

  it('continues into the next year', () => {
    const { weeks } = buildMonth(new BsCalendarHebrew(), 5787, 13, 7);
    const next = weeks.flat().filter((cell) => cell.month === 'next');
    expect(next[0].date).toEqual({ year: 5788, month: 1, day: 1 });
  });

  it('adds no extra week when the month fills its rows exactly', () => {
    // Farvardin 1405 starts on a Saturday.
    const { weeks } = buildMonth(new BsCalendarJalali(), 1405, 1, 6);
    expect(weeks[0][0].date.day).toBe(1);
    expect(weeks.length).toBe(5);
  });
});
