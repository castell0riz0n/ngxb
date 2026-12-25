import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { CheckedExample } from './examples/checked';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Basic',
    text: 'The left and right arrow keys lead from one menu to the next, and follow the direction of the text. The down key opens a menu.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'checked',
    title: 'Items to check',
    text: 'With checked, an item says whether it is on. For one of several, add role="menuitemradio".',
    component: CheckedExample,
    source: SOURCES['checked'],
  },
];
