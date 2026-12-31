import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'The errors of a form: a message at each field, a summary, and a jump to what is wrong first. For Signal Forms, reactive and template-driven forms alike.',
  examples: EXAMPLES,
  api: API,
};
