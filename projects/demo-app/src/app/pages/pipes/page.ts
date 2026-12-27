import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'Pipes for what templates show most: dates, numbers and texts, in the language of the app. Nothing gives an empty text, so you need no checks for null.',
  examples: EXAMPLES,
  api: API,
};
