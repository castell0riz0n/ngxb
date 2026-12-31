import type { BsNumerals, BsPlacement } from '@whiteink/ngxb';
import type { BsCalendarInput } from './calendars/calendar';
import type { BsDatepickerPresetName, BsDatepickerPresetRange } from './presets';

/** Interface text that the browser cannot supply. */
export interface BsDatepickerLabels extends Record<BsDatepickerPresetName, string> {
  calendar: string;
  previousMonth: string;
  nextMonth: string;
  previousYears: string;
  nextYears: string;
  chooseMonth: string;
  chooseYear: string;
  chooseEndDate: string;
  /** Name of the group of presets. */
  presets: string;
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
  /** Ranges to choose with one click, wherever `mode` is `range`. */
  presets?: readonly (BsDatepickerPresetName | { label: string; range: BsDatepickerPresetRange })[];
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
  presets: 'Ready-made ranges',
  today: 'Today',
  yesterday: 'Yesterday',
  last7Days: 'Last 7 days',
  last30Days: 'Last 30 days',
  thisWeek: 'This week',
  lastWeek: 'Last week',
  thisMonth: 'This month',
  lastMonth: 'Last month',
  thisYear: 'This year',
  lastYear: 'Last year',
};
