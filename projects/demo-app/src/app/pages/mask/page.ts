import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'Writes what someone types into a pattern, such as a phone or card number. The value is only what was typed.',
  examples: EXAMPLES,
  api: API,
};
