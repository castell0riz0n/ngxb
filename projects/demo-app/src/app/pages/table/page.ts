import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro: 'A table for many rows: it sorts, filters and turns pages, and the arrow keys move in it.',
  examples: EXAMPLES,
  api: API,
};
