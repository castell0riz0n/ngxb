import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'Things inside other things, such as folders, also as a field in a form. Children can be loaded when they are needed.',
  examples: EXAMPLES,
  api: API,
};
