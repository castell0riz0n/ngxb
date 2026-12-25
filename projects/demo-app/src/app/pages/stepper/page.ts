import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'Shows how far someone is in something with several steps, and takes them from one to the next.',
  examples: EXAMPLES,
  api: API,
};
