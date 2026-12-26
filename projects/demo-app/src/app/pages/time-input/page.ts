import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'A field for a time of the day, typed as people do: 9, 930, 21.30 or 9:30 pm. Its value is a text such as 21:30, or null.',
  examples: EXAMPLES,
  api: API,
};
