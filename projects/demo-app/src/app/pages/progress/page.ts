import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'Shows how much of something is done, as a bar or a ring. Give each a name with aria-label.',
  examples: EXAMPLES,
  api: API,
};
