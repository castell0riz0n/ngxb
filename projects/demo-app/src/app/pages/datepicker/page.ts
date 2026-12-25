import { LABELS } from '../../core/labels';
import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'One date, a range or several dates, in the Gregorian, Jalali, Hijri or Hebrew calendar. ' +
    'The value stays the same whichever calendar is on screen.',
  examples: EXAMPLES,
  api: API,
  config: (locale) => ({ datepicker: { locale, labels: LABELS[locale] } }),
};
