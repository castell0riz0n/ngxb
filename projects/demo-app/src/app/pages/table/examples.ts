import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Sort, filter and turn pages',
    text: 'Click a head to sort, and hold Shift for a second column. With the keyboard, the table is one stop for Tab: the arrows move, Enter goes into a filter and Escape comes back.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
];
