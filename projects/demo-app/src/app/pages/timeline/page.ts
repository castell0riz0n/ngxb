import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'Items in lanes along the time: across like a Gantt chart, down like a day plan, or as a list of what happened.',
  examples: EXAMPLES,
  api: API,
  config: (locale) =>
    locale === 'fa'
      ? {
          timeline: {
            labels: { timeline: 'خط زمان', today: 'امروز', previous: 'قبلی', next: 'بعدی' },
          },
        }
      : {},
};
