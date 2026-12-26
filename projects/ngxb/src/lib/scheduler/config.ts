/** Interface text that the browser cannot supply. */
export interface BsSchedulerLabels {
  today: string;
  previous: string;
  next: string;
  views: string;
  month: string;
  week: string;
  day: string;
  allDay: string;
  fullscreen: string;
  /** For the events of a day that do not fit. */
  more: (count: string) => string;
  /** Read out after the keyboard has moved or resized an event. */
  moved: (title: string, when: string) => string;
}

/** Calendar, language, digits and the first day of the week come from `datepicker`. */
export interface BsSchedulerConfig {
  /** Classes to add to every event. */
  itemClass?: string;
  labels?: Partial<BsSchedulerLabels>;
}

declare module '@whiteink/ngxb' {
  interface BsConfig {
    scheduler?: BsSchedulerConfig;
  }
}

export const DEFAULT_LABELS: BsSchedulerLabels = {
  today: 'Today',
  previous: 'Previous',
  next: 'Next',
  views: 'View',
  month: 'Month',
  week: 'Week',
  day: 'Day',
  allDay: 'All day',
  fullscreen: 'Full screen',
  more: (count) => `+${count} more`,
  moved: (title, when) => `${title}: ${when}`,
};
