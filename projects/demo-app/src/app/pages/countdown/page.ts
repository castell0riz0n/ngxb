import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro: 'Counts down for a length of time or until a moment, also after the page is loaded again.',
  examples: EXAMPLES,
  api: API,
};
