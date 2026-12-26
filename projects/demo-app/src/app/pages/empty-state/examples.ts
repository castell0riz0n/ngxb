import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { CompactExample } from './examples/compact';
import { GridExample } from './examples/grid';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'With something to do',
    text: 'The icon and the buttons are your own. Both can be left out.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'compact',
    title: 'In a card',
    text: 'A search that finds nothing is another case than a list that was never filled, so it says something else.',
    component: CompactExample,
    source: SOURCES['compact'],
  },
  {
    id: 'grid',
    title: 'In a data grid',
    text: 'The grid has a template for when it has no rows.',
    component: GridExample,
    source: SOURCES['grid'],
  },
];
