import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { ServerExample } from './examples/server';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Sort, filter and turn pages',
    text: 'Click a head to sort, and hold Shift for a second column. With the keyboard, the table is one stop for Tab: the arrows move, Enter goes into a filter and Escape comes back.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'server',
    title: 'Rows from a server',
    text: 'The grid only tells which rows it needs, also at the start, and the app loads them. The old rows stay until the new ones are there. Let the server fail to see the way back.',
    component: ServerExample,
    source: SOURCES['server'],
  },
];
