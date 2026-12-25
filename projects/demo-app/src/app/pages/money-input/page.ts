import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'A number input that knows how many digits a currency has after the point, and how it is written.',
  examples: EXAMPLES,
  api: API,
};
