import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro: 'A table in which the arrow keys move from cell to cell, to edit or choose in.',
  examples: EXAMPLES,
  api: API,
};
