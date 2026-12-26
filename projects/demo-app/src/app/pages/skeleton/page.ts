import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'Shapes that stand where something is still loading, so that the page does not jump later.',
  examples: EXAMPLES,
  api: API,
};
