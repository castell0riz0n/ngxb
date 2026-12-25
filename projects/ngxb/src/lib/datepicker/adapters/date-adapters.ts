import { Injectable } from '@angular/core';
import {
  BsCalendar,
  BsCalendarInput,
  BsDateStruct,
  dateToJulianDay,
  julianDayToDate,
  resolveCalendar,
} from '../calendars/calendar';
import { BsCalendarGregorian } from '../calendars/gregorian';

/**
 * Converts between the app's date format and Julian Day Numbers. ISO strings are the default;
 * provide another adapter for `BsDateAdapter` to change that.
 */
// @Service cannot type a default for a generic class.
@Injectable({ providedIn: 'root', useFactory: () => new BsDateIsoAdapter() })
export abstract class BsDateAdapter<D> {
  /** `null` when there is no value or it cannot be read. */
  abstract fromModel(value: D | null): number | null;
  abstract toModel(jdn: number): D;
}

/** Strings such as `1405-10-04`, always in the calendar given here. */
export class BsDateCalendarStringAdapter extends BsDateAdapter<string> {
  private readonly calendar: BsCalendar;

  constructor(calendar: BsCalendarInput) {
    super();
    this.calendar = resolveCalendar(calendar);
  }

  fromModel(value: string | null): number | null {
    // Servers often send a date with a time; only the date counts.
    const match = /^(\d{4})-(\d{2})-(\d{2})(?:[T ].*)?$/.exec(value ?? '');
    if (!match) return null;
    const [year, month, day] = match.slice(1).map(Number);
    const date = { year, month, day };
    return this.calendar.isValid(date) ? this.calendar.toJulianDay(date) : null;
  }

  toModel(jdn: number): string {
    const { year, month, day } = this.calendar.fromJulianDay(jdn);
    const pad = (value: number, length: number) => String(value).padStart(length, '0');
    return `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`;
  }
}

/** Strings such as `2026-12-25`, always Gregorian. */
// Without a decorator, Angular would make the default adapter in place of this one.
@Injectable()
export class BsDateIsoAdapter extends BsDateCalendarStringAdapter {
  constructor() {
    super(BsCalendarGregorian);
  }
}

/** `Date` objects at local midnight. */
@Injectable()
export class BsDateNativeAdapter extends BsDateAdapter<Date> {
  fromModel(value: Date | null): number | null {
    return value instanceof Date && !isNaN(value.getTime()) ? dateToJulianDay(value) : null;
  }

  toModel(jdn: number): Date {
    return julianDayToDate(jdn);
  }
}

/** Milliseconds since 1970, at local midnight. */
@Injectable()
export class BsDateTimestampAdapter extends BsDateAdapter<number> {
  private readonly native = new BsDateNativeAdapter();

  fromModel(value: number | null): number | null {
    return typeof value === 'number' ? this.native.fromModel(new Date(value)) : null;
  }

  toModel(jdn: number): number {
    return this.native.toModel(jdn).getTime();
  }
}

/** `{ year, month, day }`, always in the calendar given here. */
export class BsDateStructAdapter extends BsDateAdapter<BsDateStruct> {
  private readonly calendar: BsCalendar;

  constructor(calendar: BsCalendarInput) {
    super();
    this.calendar = resolveCalendar(calendar);
  }

  fromModel(value: BsDateStruct | null): number | null {
    return value && this.calendar.isValid(value) ? this.calendar.toJulianDay(value) : null;
  }

  toModel(jdn: number): BsDateStruct {
    return this.calendar.fromJulianDay(jdn);
  }
}
