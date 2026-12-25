import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { GroupExample } from './examples/group';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Basic',
    text: 'A click presses it, and the next one lets go.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'group',
    title: 'In a group',
    text: 'Each one is on or off by itself. To choose one of several, use radio buttons.',
    component: GroupExample,
    source: SOURCES['group'],
  },
];
