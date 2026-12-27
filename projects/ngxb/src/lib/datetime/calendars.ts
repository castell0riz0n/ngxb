import {
  BsCalendar,
  BsCalendarGregorian,
  BsCalendarHebrew,
  BsCalendarHijri,
  BsCalendarInput,
  BsCalendarJalali,
  BsDateStruct,
  ɵjulianDayToDate,
  ɵresolveCalendar,
} from '@whiteink/ngxb/datepicker';

/** The Islamic calendar of Saudi Arabia. Its months follow no rule, but `Intl` knows them. */
class UmmAlQura extends BsCalendarHijri {
  override readonly id = 'islamic-umalqura';
  override readonly intlId = 'islamic-umalqura';
  private readonly intl = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura-nu-latn', {
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  });

  override fromJulianDay(jdn: number): BsDateStruct {
    const noon = ɵjulianDayToDate(jdn).setHours(12);
    const parts = this.intl.formatToParts(noon).map(({ type, value }) => [type, Number(value)]);
    const { year, month, day } = Object.fromEntries(parts);
    return { year, month, day };
  }

  override toJulianDay({ year, month, day }: BsDateStruct): number {
    // Never more than three days from the calendar with rules.
    const guess = super.toJulianDay({ year, month, day: 1 });
    const first = [0, 1, -1, 2, -2, 3, -3].find((days) => {
      const date = this.fromJulianDay(guess + days);
      return date.day === 1 && date.month === month;
    });
    return guess + (first ?? 0) + day - 1;
  }

  override getDaysInMonth(year: number, month: number): number {
    const next = month === 12 ? { year: year + 1, month: 1 } : { year, month: month + 1 };
    return this.toJulianDay({ ...next, day: 1 }) - this.toJulianDay({ year, month, day: 1 });
  }
}

const NAMES = {
  gregorian: BsCalendarGregorian,
  gregory: BsCalendarGregorian,
  persian: BsCalendarJalali,
  jalali: BsCalendarJalali,
  hijri: BsCalendarHijri,
  islamic: BsCalendarHijri,
  'islamic-civil': BsCalendarHijri,
  'islamic-umalqura': UmmAlQura,
  hebrew: BsCalendarHebrew,
};

/** The names of `Intl`, and those of the datepicker. */
export type BsCalendarName = keyof typeof NAMES;
/** A name, or a calendar of the datepicker. */
export type BsDateTimeCalendar = BsCalendarName | BsCalendarInput;

export function toCalendar(calendar: BsDateTimeCalendar = 'gregorian'): BsCalendar {
  if (typeof calendar !== 'string') return ɵresolveCalendar(calendar);
  if (!Object.hasOwn(NAMES, calendar)) {
    throw new RangeError(`BsDateTimeService: "${calendar}" is not one of its calendars.`);
  }
  return ɵresolveCalendar(NAMES[calendar]);
}
