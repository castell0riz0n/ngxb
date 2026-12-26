import type { BsPlacement } from '@whiteink/ngxb';
import type { BsCalendarInput } from './calendars/calendar';
import type { BsNumerals } from './i18n';

/** Interface text that the browser cannot supply. */
export interface BsDatepickerLabels {
  calendar: string;
  previousMonth: string;
  nextMonth: string;
  previousYears: string;
  nextYears: string;
  chooseMonth: string;
  chooseYear: string;
  chooseEndDate: string;
}

export interface BsDatepickerConfig {
  calendar?: BsCalendarInput;
  locale?: string;
  /** Digits to use in place of the locale's own. */
  numerals?: BsNumerals;
  /** 1 = Monday … 7 = Sunday. */
  firstDayOfWeek?: number;
  displayMonths?: number;
  outsideDays?: 'visible' | 'hidden';
  secondaryCalendar?: BsCalendarInput;
  secondaryLocale?: string;
  placement?: BsPlacement;
  showOnFocus?: boolean;
  /** For the calendar that opens under a field. */
  panelClass?: string;
  /** Pattern for the text in the input, such as `YYYY/MM/DD`. */
  format?: string;
  labels?: Partial<BsDatepickerLabels>;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    datepicker?: BsDatepickerConfig;
  }
}

export const DEFAULT_LABELS: BsDatepickerLabels = {
  calendar: 'Calendar',
  previousMonth: 'Previous month',
  nextMonth: 'Next month',
  previousYears: 'Previous years',
  nextYears: 'Next years',
  chooseMonth: 'Choose month',
  chooseYear: 'Choose year',
  chooseEndDate: 'Choose an end date.',
};
