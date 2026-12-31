import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'The provinces of Iran with their codes, and its holidays that have a fixed day in the Jalali calendar. It is an entry point of its own, so an app that does not need it does not load it.',
  examples: EXAMPLES,
  api: API,
};
