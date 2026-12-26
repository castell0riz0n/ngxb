import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'The small parts at work in one list. Each has a page of its own, with everything it can do.',
  examples: EXAMPLES,
  api: API,
};
