import {
  BsCalendar,
  BsDateStruct,
  ɵdateToJulianDay,
  ɵjulianDayToDate,
} from '@whiteink/ngxb/datepicker';

export type BsTimelineScale = 'month-grid' | 'day' | '12h' | '6h' | '4h' | '2h';

export const DAY = 1440;

const div = (a: number, b: number) => Math.floor(a / b);
const mod = (a: number, b: number) => a - b * Math.floor(a / b);

/** How long one column of the scale is, in minutes. */
export function slotMinutes(scale: BsTimelineScale): number {
  return scale === 'month-grid' || scale === 'day' ? DAY : parseInt(scale) * 60;
}

/** Minutes on the wall clock since day 0 of the Julian Day Numbers. An hour that summer time skips has no gap here. */
export function toMinutes(date: Date): number {
  return ɵdateToJulianDay(date) * DAY + date.getHours() * 60 + date.getMinutes();
}

export function fromMinutes(minutes: number): Date {
  const date = ɵjulianDayToDate(div(minutes, DAY));
  date.setHours(0, mod(minutes, DAY));
  return date;
}

export const snap = (minutes: number, step: number) => Math.round(minutes / step) * step;

export interface TimelineGroup {
  /** The first day of the group. */
  jdn: number;
  date: BsDateStruct;
  /** How many slots are below it. */
  span: number;
}

export interface TimelineRange {
  /** In minutes, the end not included. */
  start: number;
  end: number;
  /** Where each slot starts. */
  slots: number[];
  /** The upper row of the header: months above days, or days above hours. */
  groups: TimelineGroup[];
  /** The first day of each weekend day, in slots from the start. */
  weekends: { at: number; span: number }[];
}

/** The usual days off where a week starts on that day. 1 = Monday … 7 = Sunday. */
export function weekendOf(firstDayOfWeek: number): number[] {
  if (firstDayOfWeek === 1) return [6, 7];
  if (firstDayOfWeek === 7) return [5, 6];
  return [mod(firstDayOfWeek - 2, 7) + 1];
}

/**
 * What the timeline shows. `month-grid` shows whole months of the calendar around the day,
 * every other scale shows `days` days from it.
 */
export function buildRange(
  calendar: BsCalendar,
  day: number,
  scale: BsTimelineScale,
  days: number,
  months: number,
  weekend: readonly number[],
): TimelineRange {
  const step = slotMinutes(scale);
  const perDay = DAY / step;
  const groups: TimelineGroup[] = [];
  let first = day;
  if (scale === 'month-grid') {
    let month = { ...calendar.fromJulianDay(day), day: 1 };
    first = calendar.toJulianDay(month);
    days = 0;
    for (let i = 0; i < Math.max(1, months); i++) {
      const span = calendar.getDaysInMonth(month.year, month.month);
      groups.push({ jdn: first + days, date: month, span });
      days += span;
      month = calendar.getNext(month, 'm');
    }
  } else {
    days = Math.max(1, days);
    for (let i = 0; i < days; i++) {
      groups.push({ jdn: first + i, date: calendar.fromJulianDay(first + i), span: perDay });
    }
    // One row is enough where a column is a day.
    if (perDay === 1) groups.length = 0;
  }
  const start = first * DAY;
  const weekends = [];
  for (let i = 0; i < days; i++) {
    if (weekend.includes(mod(first + i, 7) + 1)) weekends.push({ at: i * perDay, span: perDay });
  }
  return {
    start,
    end: start + days * DAY,
    slots: Array.from({ length: days * perDay }, (_, i) => start + i * step),
    groups,
    weekends,
  };
}

/** Where a time is between the ends of the range, from 0 to 1. */
export function place(minutes: number, range: { start: number; end: number }): number {
  return Math.min(1, Math.max(0, (minutes - range.start) / (range.end - range.start)));
}

type Corner = readonly [along: number, across: number];

/**
 * The corners of a line from the end of an item to the start of another. `way` is -1 where the time
 * runs to the left, and `room` is how far the line goes aside to pass an item in the same row.
 */
export function connect(from: Corner, to: Corner, way: 1 | -1, room: number, gap = 8): Corner[] {
  const out = from[0] + way * gap;
  const into = to[0] - way * gap;
  if ((into - out) * way >= 0) return [from, [out, from[1]], [out, to[1]], to];
  const isSameRow = Math.abs(from[1] - to[1]) < 1;
  const middle = isSameRow ? from[1] + room : (from[1] + to[1]) / 2;
  return [from, [out, from[1]], [out, middle], [into, middle], [into, to[1]], to];
}

/** A row for each item, so that those at the same time are below each other. Returns the rows by index. */
export function stack(items: { start: number; end: number }[]): number[] {
  const rows: number[] = [];
  const result: number[] = new Array(items.length);
  const order = items.map((_, i) => i).sort((a, b) => items[a].start - items[b].start || a - b);
  for (const i of order) {
    // A milestone has no length, but takes room.
    const end = Math.max(items[i].end, items[i].start + 1);
    let row = rows.findIndex((free) => free <= items[i].start);
    if (row < 0) row = rows.length;
    rows[row] = end;
    result[i] = row;
  }
  return result;
}
