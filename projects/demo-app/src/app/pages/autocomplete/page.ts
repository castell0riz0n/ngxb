import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro: 'A text field that proposes texts while someone types. Any other text is fine as well.',
  examples: EXAMPLES,
  api: API,
};
