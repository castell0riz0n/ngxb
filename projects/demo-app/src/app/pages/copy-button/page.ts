import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro: 'Puts a text in the clipboard with one press, and says that it did.',
  examples: EXAMPLES,
  api: API,
};
