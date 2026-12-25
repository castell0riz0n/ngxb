import { BsCalendarJalali } from './calendars/jalali';
import { moveByKey } from './key-movement';

describe('moveByKey', () => {
  const calendar = new BsCalendarJalali();
  const DAY = 2461400; // Friday 1405-10-04
  const move = (key: string, options: { shift?: boolean; rtl?: boolean } = {}) =>
    moveByKey(calendar, DAY, key, { shift: false, rtl: false, firstDayOfWeek: 6, ...options });
  const jalali = (key: string, shift: boolean) => {
    const jdn = move(key, { shift });
    return jdn && calendar.fromJulianDay(jdn);
  };

  it('moves by day, following the direction', () => {
    expect(move('ArrowRight')).toBe(DAY + 1);
    expect(move('ArrowLeft')).toBe(DAY - 1);
    expect(move('ArrowRight', { rtl: true })).toBe(DAY - 1);
    expect(move('ArrowLeft', { rtl: true })).toBe(DAY + 1);
  });
  it('moves by week, and to the ends of the week', () => {
    expect(move('ArrowDown')).toBe(DAY + 7);
    expect(move('ArrowUp')).toBe(DAY - 7);
    expect(move('Home')).toBe(2461394);
    expect(move('End')).toBe(2461400);
  });
  it('moves by month and year', () => {
    expect(jalali('PageDown', false)).toEqual({ year: 1405, month: 11, day: 4 });
    expect(jalali('PageUp', false)).toEqual({ year: 1405, month: 9, day: 4 });
    expect(jalali('PageDown', true)).toEqual({ year: 1406, month: 10, day: 4 });
    expect(jalali('PageUp', true)).toEqual({ year: 1404, month: 10, day: 4 });
  });
  it('leaves other keys alone', () => expect(move('a')).toBeNull());
});
