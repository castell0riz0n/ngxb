import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { DismissExample } from './examples/dismiss';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Basic',
    text: 'A calm one has role status, an urgent one role alert.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'dismiss',
    title: 'Dismiss',
    text: 'Fades out. The app then moves focus, because the button that had it is gone.',
    component: DismissExample,
    source: SOURCES['dismiss'],
  },
];
