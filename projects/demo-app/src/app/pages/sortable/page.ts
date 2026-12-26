import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'A list that people put in order: with the mouse, a finger, the keyboard, or two clicks. It writes the new order into your array.',
  examples: EXAMPLES,
  api: API,
};
