import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'Every component can be changed from the outside, always in the same few ways. What stands nearest to it wins.',
  examples: EXAMPLES,
  api: API,
};
