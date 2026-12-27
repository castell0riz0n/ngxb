import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'A service for dates and times between time zones and calendars, for weeks, weekdays, quarters and the time between two dates, with nothing but Intl and the calendars of the datepicker. For a date alone, the datepicker is enough.',
  examples: EXAMPLES,
  api: API,
};
