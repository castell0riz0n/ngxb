import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'Widgets that people arrange as they like: with the mouse, a finger or the keyboard. The layout is plain JSON, which is kept in the browser or on a server.',
  examples: EXAMPLES,
  api: API,
};
