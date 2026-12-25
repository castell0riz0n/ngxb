import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro: 'Chooses one or several values from a list, with a search if you want one.',
  examples: EXAMPLES,
  api: API,
};
