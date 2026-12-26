import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'Covers the page or a part of it while something is going on, so that nobody uses it meanwhile.',
  examples: EXAMPLES,
  api: API,
};
