import { BsCalendar, BsDateStruct, mod } from './calendars/calendar';

export interface DayCell {
  jdn: number;
  date: BsDateStruct;
  month: 'prev' | 'current' | 'next';
}

export interface MonthGrid {
  year: number;
  month: number;
  /** 1 = Monday … 7 = Sunday, in the order shown. */
  weekdays: number[];
  weeks: DayCell[][];
}

/** The weeks that contain the month, filled up with days of the months around it. */
export function buildMonth(
  calendar: BsCalendar,
  year: number,
  month: number,
  firstDayOfWeek: number,
): MonthGrid {
  const length = calendar.getDaysPerWeek();
  const firstDate = { year, month, day: 1 };
  const first = calendar.toJulianDay(firstDate);
  const last = first + calendar.getDaysInMonth(year, month) - 1;

  const weeks: DayCell[][] = [];
  let jdn = first - mod(calendar.getDayOfWeek(firstDate) - firstDayOfWeek, length);
  while (jdn <= last) {
    weeks.push(
      Array.from({ length }, () => {
        const place = jdn < first ? 'prev' : jdn > last ? 'next' : 'current';
        return { jdn, date: calendar.fromJulianDay(jdn++), month: place };
      }),
    );
  }
  const weekdays = Array.from({ length }, (_, i) => mod(firstDayOfWeek - 1 + i, length) + 1);
  return { year, month, weekdays, weeks };
}
