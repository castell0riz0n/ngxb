import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro: 'Takes several short texts, each of which becomes a chip on Enter.',
  examples: EXAMPLES,
  api: API,
};
