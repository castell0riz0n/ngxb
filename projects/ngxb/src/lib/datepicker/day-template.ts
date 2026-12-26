import { Directive } from '@angular/core';
import type { BsCalendar, BsDateStruct } from './calendars/calendar';

/** What a day template can use. */
export interface BsDayContext<D = unknown> {
  /** The date in the calendar on screen. */
  $implicit: BsDateStruct;
  /** The same day as the model stores it, whatever calendar is on screen. */
  value: D;
  calendar: BsCalendar;
  /** The day number in the locale's digits. */
  text: string;
  selected: boolean;
  disabled: boolean;
  today: boolean;
  /** Belongs to the month before or after. */
  outside: boolean;
  /** Belongs to the chosen range or to its preview, ends included. */
  inRange: boolean;
  /** The date in the secondary calendar. */
  secondary: BsDateStruct | null;
  /** The text from `dayNote`. */
  note: string | null;
}

/** Types the variables of a template that is passed to `dayTemplate`. */
@Directive({ selector: 'ng-template[bsDay]' })
export class BsDayTemplate {
  static ngTemplateContextGuard(_: BsDayTemplate, context: unknown): context is BsDayContext {
    return true;
  }
}

/** What a footer template can use. */
export interface BsCalendarFooterContext {
  $implicit: {
    /** Chooses today, like a click on it. */
    chooseToday(): void;
    clear(): void;
  };
}

/** Types the variables of a template that is passed to `footerTemplate`. */
@Directive({ selector: 'ng-template[bsCalendarFooter]' })
export class BsCalendarFooter {
  static ngTemplateContextGuard(
    _: BsCalendarFooter,
    context: unknown,
  ): context is BsCalendarFooterContext {
    return true;
  }
}
