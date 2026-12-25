import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'A search field that waits until someone stops typing, and can be reached with a shortcut.',
  examples: EXAMPLES,
  api: API,
};
