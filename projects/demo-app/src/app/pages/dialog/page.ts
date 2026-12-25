import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'A window over the page, on the browser’s own <dialog>. Focus stays inside and returns to ' +
    'where it was.',
  examples: EXAMPLES,
  api: API,
};
