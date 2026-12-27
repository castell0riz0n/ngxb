import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'Services for what nearly every app needs from the browser: signals that follow it, and methods that do not fail. Inject them where you need them. On a server, they do nothing and give values to draw with.',
  examples: EXAMPLES,
  api: API,
};
