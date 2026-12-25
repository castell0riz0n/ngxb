import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'A panel that slides in from a side of the window. On a wide page, its contents can be a ' +
    'part of the page instead.',
  examples: EXAMPLES,
  api: API,
};
