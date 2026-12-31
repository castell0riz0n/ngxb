import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'Leads people through a page: one part after the other is lit, with a text beside it. The rest cannot be used until the tour ends.',
  examples: EXAMPLES,
  api: API,
};
