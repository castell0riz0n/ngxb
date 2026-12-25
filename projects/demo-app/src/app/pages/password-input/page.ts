import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'A password that people can look at while they type it, and a list of the rules it has to keep.',
  examples: EXAMPLES,
  api: API,
};
