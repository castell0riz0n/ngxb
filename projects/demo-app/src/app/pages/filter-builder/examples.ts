import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { FormExample } from './examples/form';
import { OwnExample } from './examples/own';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Rules and groups',
    text: 'bsFilterPredicate turns the filter into a function for the rows. A rule without a value does not count yet, and no rule means everything.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'form',
    title: 'In a form',
    text: 'The filter is plain JSON, so it can be sent and kept. While a rule has no value, the form is not valid. With maxDepth 1 there are no groups.',
    component: FormExample,
    source: SOURCES['form'],
  },
  {
    id: 'own',
    title: 'An editor of your own',
    text: 'ng-template[bsFilterValue] draws the value of one field. set writes it.',
    component: OwnExample,
    source: SOURCES['own'],
  },
];
