import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro: 'A message in the page, which may be dismissed.',
  examples: EXAMPLES,
  api: API,
};
