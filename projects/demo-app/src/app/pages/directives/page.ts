import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'Small directives for elements of your own: clicks, the focus, fields, sizes, scrolling and pictures. They clean up after themselves and do nothing on a server.',
  examples: EXAMPLES,
  api: API,
};
