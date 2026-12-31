import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'Shows parts of a page, and opens routes, only to those who may use them. It hides things and protects nothing: everything in a browser can be changed, so the server has to check each request.',
  examples: EXAMPLES,
  api: API,
};
