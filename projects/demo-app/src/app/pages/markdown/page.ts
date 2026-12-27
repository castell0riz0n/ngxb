import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'Draws Markdown, also that of people whom you do not know. It needs the package marked: npm install marked.',
  examples: EXAMPLES,
  api: API,
  config: (locale) =>
    locale === 'fa'
      ? {
          markdown: {
            labels: {
              copyCode: 'کپی کد',
              anchor: (heading) => `پیوند به ${heading}`,
              zoom: (alt) => `نمایش بزرگ‌تر ${alt}`,
              close: 'بستن',
              task: (isDone) => (isDone ? 'انجام شده' : 'انجام نشده'),
              callouts: {
                note: 'نکته',
                tip: 'پیشنهاد',
                important: 'مهم',
                warning: 'هشدار',
                caution: 'خطر',
              },
            },
          },
        }
      : {},
};
