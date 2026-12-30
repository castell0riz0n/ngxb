import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'For apps in Persian, and for Iran: letters and digits as they should be stored, search, numbers in words, and checks of national IDs, cards, Sheba and telephone numbers. Most are plain functions, which also work on a server.',
  examples: EXAMPLES,
  api: API,
};
