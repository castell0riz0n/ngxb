import type { DemoPage } from '../../shared/component-page';
import { API } from './api';
import { EXAMPLES } from './examples';

export const PAGE: DemoPage = {
  intro:
    'Takes files by a drop or from the picker, keeps to your limits, sends them and works in every form. The limits help the person, no more: a server has to check type, size and number again.',
  examples: EXAMPLES,
  api: API,
};
