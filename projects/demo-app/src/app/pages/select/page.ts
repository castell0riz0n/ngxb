import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'Chooses one value from a list. The field is a button, and a search is at the top of the list if you want one.',
  examples: EXAMPLES,
  api: API,
};
