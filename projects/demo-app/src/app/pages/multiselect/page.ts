import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'Chooses several values from a list with check boxes. The chosen ones are chips in the field.',
  examples: EXAMPLES,
  api: API,
};
