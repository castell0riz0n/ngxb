import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro: 'What can be done with something, after a right click on it or when a finger rests on it.',
  examples: EXAMPLES,
  api: API,
  config: (locale) => (locale === 'fa' ? { menu: { backLabel: 'بازگشت' } } : {}),
};
