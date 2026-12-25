import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'A panel that comes up from the bottom of the window. A finger can swipe it away, or pull it up to the whole window.',
  examples: EXAMPLES,
  api: API,
};
