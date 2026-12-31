import { BsDateIsoAdapter } from './adapters/date-adapters';
import type { BsCalendar } from './calendars/calendar';
import { BsCalendarGregorian } from './calendars/gregorian';
import { BsCalendarHebrew } from './calendars/hebrew';
import { BsCalendarHijri } from './calendars/hijri';
import { BsCalendarJalali } from './calendars/jalali';
import { BsDatepickerPresetName, getPreset } from './presets';

const iso = new BsDateIsoAdapter();
const get = (
  name: BsDatepickerPresetName,
  today: string,
  calendar: BsCalendar = new BsCalendarGregorian(),
  weekStart = calendar.getFirstDayOfWeek(),
) => getPreset(name, iso.fromModel(today)!, calendar, weekStart).map((day) => iso.toModel(day));

describe('getPreset', () => {
  it.each<[BsDatepickerPresetName, string, string]>([
    ['today', '2026-12-25', '2026-12-25'],
    ['yesterday', '2026-12-24', '2026-12-24'],
    ['last7Days', '2026-12-19', '2026-12-25'],
    ['last30Days', '2026-11-26', '2026-12-25'],
    ['thisWeek', '2026-12-21', '2026-12-27'],
    ['lastWeek', '2026-12-14', '2026-12-20'],
    ['thisMonth', '2026-12-01', '2026-12-31'],
    ['lastMonth', '2026-11-01', '2026-11-30'],
    ['thisYear', '2026-01-01', '2026-12-31'],
    ['lastYear', '2025-01-01', '2025-12-31'],
  ])('knows %s', (name, start, end) => {
    expect(get(name, '2026-12-25')).toEqual([start, end]);
  });

  // From the calendars of `Intl`, not from ours.
  it.each<[string, BsCalendar, string, string[]]>([
    [
      'Jalali',
      new BsCalendarJalali(),
      '2026-12-25',
      ['2026-12-22', '2027-01-20', '2026-11-22', '2026-12-21'].concat(
        ['2026-03-21', '2027-03-20', '2025-03-21', '2026-03-20'], // 1405 and 1404
      ),
    ],
    [
      'Jalali at Nowruz',
      new BsCalendarJalali(),
      '2026-03-21',
      ['2026-03-21', '2026-04-20', '2026-02-20', '2026-03-20'].concat(
        ['2026-03-21', '2027-03-20', '2025-03-21', '2026-03-20'], // 1405 and 1404
      ),
    ],
    [
      'Hijri',
      new BsCalendarHijri(),
      '2026-12-25',
      ['2026-12-11', '2027-01-09', '2026-11-12', '2026-12-10'].concat(
        ['2026-06-17', '2027-06-05', '2025-06-27', '2026-06-16'], // 1448 and 1447
      ),
    ],
    [
      'Hebrew, in a year of 13 months',
      new BsCalendarHebrew(),
      '2024-03-20',
      ['2024-03-11', '2024-04-08', '2024-02-10', '2024-03-10'].concat(
        ['2023-09-16', '2024-10-02', '2022-09-26', '2023-09-15'], // 5784 and 5783
      ),
    ],
    [
      'Hebrew, in its first month',
      new BsCalendarHebrew(),
      '2024-10-05',
      ['2024-10-03', '2024-11-01', '2024-09-04', '2024-10-02'].concat(
        ['2024-10-03', '2025-09-22', '2023-09-16', '2024-10-02'], // 5785 and 5784
      ),
    ],
  ])('takes months and years from the calendar: %s', (_, calendar, today, expected) => {
    const names = ['thisMonth', 'lastMonth', 'thisYear', 'lastYear'] as const;
    expect(names.flatMap((name) => get(name, today, calendar))).toEqual(expected);
  });

  it('follows a Hijri calendar that is a day ahead', () => {
    expect(get('thisMonth', '2026-12-25', new BsCalendarHijri(1))).toEqual([
      '2026-12-10',
      '2027-01-08',
    ]);
  });

  it('begins weeks as the picker does', () => {
    // Saturday, the first day of the Iranian week.
    expect(get('thisWeek', '2026-12-25', new BsCalendarJalali())).toEqual([
      '2026-12-19',
      '2026-12-25',
    ]);
    expect(get('thisWeek', '2026-12-25', undefined, 7)).toEqual(['2026-12-20', '2026-12-26']);
    expect(get('thisWeek', '2026-12-25', undefined, 5)).toEqual(['2026-12-25', '2026-12-31']);
    expect(get('lastWeek', '2026-12-25', undefined, 5)).toEqual(['2026-12-18', '2026-12-24']);
  });
});
