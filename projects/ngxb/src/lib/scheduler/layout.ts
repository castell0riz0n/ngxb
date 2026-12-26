import { ɵdateToJulianDay, ɵjulianDayToDate } from '@whiteink/ngxb/datepicker';
import type { BsSchedulerColumn, BsSchedulerPlaced } from './model';

export const DAY = 1440;

/**
 * Minutes on the clock on the wall, counted over the Julian Day Numbers. Every day has 1440, also
 * those on which the clocks change.
 */
export const toStamp = (date: Date) =>
  ɵdateToJulianDay(date) * DAY + date.getHours() * 60 + date.getMinutes();

export const dayOf = (stamp: number) => Math.floor(stamp / DAY);
export const minuteOf = (stamp: number) => stamp - dayOf(stamp) * DAY;
/** The last day of something that ends right before `end`. */
export const lastDayOf = (end: number) => dayOf(end - 1);

export function toDate(stamp: number): Date {
  const date = ɵjulianDayToDate(dayOf(stamp));
  date.setHours(0, minuteOf(stamp));
  return date;
}

export const snap = (stamp: number, minutes: number) => Math.round(stamp / minutes) * minutes;

/** In a row above the hours, and as a bar in a month. */
export const isBar = ({ event, start, end }: BsSchedulerPlaced) =>
  !!event.allDay || end - start >= DAY;

/** An event in the columns from `from` to `to`, in a row of its own. */
export interface Bar<T> {
  item: BsSchedulerPlaced<T>;
  from: number;
  to: number;
  row: number;
  isStart: boolean;
  isEnd: boolean;
}

const isIn = (item: BsSchedulerPlaced, { jdn, resourceId }: BsSchedulerColumn) =>
  dayOf(item.start) <= jdn &&
  lastDayOf(item.end) >= jdn &&
  (resourceId === undefined || resourceId === item.resourceId);

/** Lays events of whole days, or the events of a month, into as few rows as possible. */
export function layBars<T>(
  items: readonly BsSchedulerPlaced<T>[],
  columns: readonly BsSchedulerColumn[],
): Bar<T>[] {
  const bars = items.flatMap((item) => {
    const from = columns.findIndex((column) => isIn(item, column));
    if (from < 0) return [];
    let to = from;
    while (to + 1 < columns.length && isIn(item, columns[to + 1])) to++;
    const isStart = dayOf(item.start) === columns[from].jdn;
    return [{ item, from, to, row: 0, isStart, isEnd: lastDayOf(item.end) === columns[to].jdn }];
  });
  bars.sort((a, b) => a.from - b.from || b.to - a.to || a.item.start - b.item.start);
  /** The first free column of each row. */
  const free: number[] = [];
  for (const bar of bars) {
    const row = free.findIndex((column) => column <= bar.from);
    bar.row = row < 0 ? free.length : row;
    free[bar.row] = bar.to + 1;
  }
  return bars;
}

/** The part of an event in one column, from 0 to 1, beside those at the same time. */
export interface Block<T> {
  item: BsSchedulerPlaced<T>;
  column: number;
  top: number;
  bottom: number;
  lane: number;
  lanes: number;
  isStart: boolean;
  isEnd: boolean;
}

/** Shorter events could not be read, so they take the room of these minutes. */
const SHORTEST = 20;

/** Lays events into the hours from `first` to `last`, given in minutes. */
export function layBlocks<T>(
  items: readonly BsSchedulerPlaced<T>[],
  columns: readonly BsSchedulerColumn[],
  first: number,
  last: number,
): Block<T>[] {
  return columns.flatMap((column, index) => {
    const dayStart = column.jdn * DAY;
    const [from, to] = [dayStart + first, dayStart + last];
    const parts = items
      .filter((item) => isIn(item, column) && item.start < to && item.end > from)
      .map((item) => {
        const start = Math.max(item.start, from);
        const end = Math.max(Math.min(item.end, to), start + SHORTEST);
        return { item, start, end, lane: 0, lanes: 1 };
      })
      .sort((a, b) => a.start - b.start || b.end - a.end);

    /** Those that touch each other, directly or through others, share the width. */
    let group: typeof parts = [];
    let ends: number[] = [];
    const close = () => {
      for (const part of group) part.lanes = ends.length;
      group = [];
      ends = [];
    };
    for (const part of parts) {
      if (ends.every((end) => end <= part.start)) close();
      const lane = ends.findIndex((end) => end <= part.start);
      part.lane = lane < 0 ? ends.length : lane;
      ends[part.lane] = part.end;
      group.push(part);
    }
    close();
    return parts.map(({ item, start, end, lane, lanes }) => ({
      item,
      column: index,
      top: (start - from) / (to - from),
      bottom: Math.min(1, (end - from) / (to - from)),
      lane,
      lanes,
      isStart: item.start >= from,
      isEnd: item.end <= to,
    }));
  });
}
