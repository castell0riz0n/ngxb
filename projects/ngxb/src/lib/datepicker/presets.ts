import { BsCalendar, BsDateStruct, mod } from './calendars/calendar';
import type { BsDateRange, BsDayInfo } from './datepicker-base';

/**
 * `last7Days` and `last30Days` end today. Weeks, months and years are whole, and those of the
 * calendar on screen.
 */
export type BsDatepickerPresetName =
  | 'today'
  | 'yesterday'
  | 'last7Days'
  | 'last30Days'
  | 'thisWeek'
  | 'lastWeek'
  | 'thisMonth'
  | 'lastMonth'
  | 'thisYear'
  | 'lastYear';

/** Finds the days of a preset that depends on today. Gets and gives dates of the calendar on screen. */
export type BsDatepickerPresetRange<D = unknown> = (
  today: BsDateStruct,
  info: BsDayInfo<D>,
) => BsDateRange<BsDateStruct>;

/** A range of your own to choose with one click. */
export interface BsDatepickerPreset<D = unknown> {
  label: string;
  /** Always the same days, as the model stores them, or a function. */
  range: BsDateRange<D> | BsDatepickerPresetRange<D>;
}

/** The first and the last day of a preset, as Julian Day Numbers. */
export function getPreset(
  name: BsDatepickerPresetName,
  today: number,
  calendar: BsCalendar,
  firstDayOfWeek: number,
): [start: number, end: number] {
  const date = calendar.fromJulianDay(today);
  const week = today - mod(calendar.getDayOfWeek(date) - firstDayOfWeek, calendar.getDaysPerWeek());
  const month = { ...date, day: 1 };
  const year = { year: date.year, month: 1, day: 1 };
  /** From one date to the day before another. */
  const between = (start: BsDateStruct, next: BsDateStruct): [number, number] => [
    calendar.toJulianDay(start),
    calendar.toJulianDay(next) - 1,
  ];
  switch (name) {
    case 'today':
      return [today, today];
    case 'yesterday':
      return [today - 1, today - 1];
    case 'last7Days':
      return [today - 6, today];
    case 'last30Days':
      return [today - 29, today];
    case 'thisWeek':
      return [week, week + calendar.getDaysPerWeek() - 1];
    case 'lastWeek':
      return [week - calendar.getDaysPerWeek(), week - 1];
    case 'thisMonth':
      return between(month, calendar.getNext(month, 'm'));
    case 'lastMonth':
      return between(calendar.getPrev(month, 'm'), month);
    case 'thisYear':
      return between(year, { ...year, year: year.year + 1 });
    case 'lastYear':
      return between({ ...year, year: year.year - 1 }, year);
  }
}
