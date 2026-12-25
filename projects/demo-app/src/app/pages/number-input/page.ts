import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'A field for a number, written as a language writes it while someone types. Its value is a number or null, never text.',
  examples: EXAMPLES,
  api: API,
};
