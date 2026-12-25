import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro: 'Shows how strong a password is, while someone types it.',
  examples: EXAMPLES,
  api: API,
};
