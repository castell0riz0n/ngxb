import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'Rules that people put together themselves: which field, how to compare it, and with what. Groups need all of their rules, or any.',
  examples: EXAMPLES,
  api: API,
};
