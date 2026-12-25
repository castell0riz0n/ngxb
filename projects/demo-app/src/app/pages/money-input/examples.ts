import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { ChoiceExample } from './examples/choice';
import { DirectiveExample } from './examples/directive';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'One amount, four currencies',
    text: 'Browsers know the currencies. The toman is no official one, so the library adds it.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'choice',
    title: 'A choice of currencies',
    text: 'The value then holds the amount and the currency. The yen has no digits after the point.',
    component: ChoiceExample,
    source: SOURCES['choice'],
  },
  {
    id: 'directive',
    title: 'On an input of your own',
    text: 'The directive gives the symbol, and you place it.',
    component: DirectiveExample,
    source: SOURCES['directive'],
  },
];
