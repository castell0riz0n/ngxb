import type { Example } from '../../shared/component-page';
import { ListExample } from './examples/list';
import { ShapesExample } from './examples/shapes';
import { TableExample } from './examples/table';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'list',
    title: 'While a list loads',
    text: 'Screen readers do not hear a skeleton. They learn from aria-busy that the part is not ready.',
    component: ListExample,
    source: SOURCES['list'],
  },
  {
    id: 'shapes',
    title: 'Shapes',
    text: 'A text, a circle, a box and a card, each with a glow, a wave or no movement.',
    component: ShapesExample,
    source: SOURCES['shapes'],
  },
  {
    id: 'table',
    title: 'Rows of a table',
    text: 'A row has to be a real tr, so this one is an attribute.',
    component: TableExample,
    source: SOURCES['table'],
  },
];
