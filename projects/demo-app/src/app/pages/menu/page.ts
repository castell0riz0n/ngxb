import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro: 'A list of actions, or a small form, that opens beside a button.',
  examples: EXAMPLES,
  api: API,
  config: (locale) => (locale === 'fa' ? { menu: { backLabel: 'بازگشت' } } : {}),
};
