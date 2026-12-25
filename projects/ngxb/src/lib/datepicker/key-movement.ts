import { BsCalendar, mod } from './calendars/calendar';

/** The day a key moves to, or `null` when the key does not move. */
export function moveByKey(
  calendar: BsCalendar,
  jdn: number,
  key: string,
  { shift, rtl, firstDayOfWeek }: { shift: boolean; rtl: boolean; firstDayOfWeek: number },
): number | null {
  const date = calendar.fromJulianDay(jdn);
  const week = calendar.getDaysPerWeek();
  const daysIntoWeek = mod(calendar.getDayOfWeek(date) - firstDayOfWeek, week);
  const period = shift ? 'y' : 'm';
  switch (key) {
    case 'ArrowLeft':
      return jdn + (rtl ? 1 : -1);
    case 'ArrowRight':
      return jdn + (rtl ? -1 : 1);
    case 'ArrowUp':
      return jdn - week;
    case 'ArrowDown':
      return jdn + week;
    case 'Home':
      return jdn - daysIntoWeek;
    case 'End':
      return jdn - daysIntoWeek + week - 1;
    case 'PageUp':
      return calendar.toJulianDay(calendar.getPrev(date, period));
    case 'PageDown':
      return calendar.toJulianDay(calendar.getNext(date, period));
    default:
      return null;
  }
}
