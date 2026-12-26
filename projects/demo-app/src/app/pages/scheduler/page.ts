import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'Events in a month, a week or a day, in four calendars. They can be moved, made longer and put in from outside.',
  examples: EXAMPLES,
  api: API,
  config: (locale) =>
    locale === 'fa'
      ? {
          scheduler: {
            labels: {
              today: 'امروز',
              previous: 'قبلی',
              next: 'بعدی',
              views: 'نما',
              month: 'ماه',
              week: 'هفته',
              day: 'روز',
              allDay: 'تمام روز',
              fullscreen: 'تمام صفحه',
              more: (count) => `${count} مورد دیگر`,
            },
          },
        }
      : {},
};
