import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro: 'A button that stays pressed until the next click.',
  examples: EXAMPLES,
  api: API,
};
