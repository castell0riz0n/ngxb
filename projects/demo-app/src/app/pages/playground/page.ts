import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'One form with most of the fields, to see that they work together and what the form gets from them: numbers, texts, dates and amounts of money, never text that looks like one.',
  examples: EXAMPLES,
  api: API,
};
