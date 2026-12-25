import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { DirectiveExample } from './examples/directive';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'With an answer that takes a while',
    text: 'Enter searches at once, Escape empties the field.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'directive',
    title: 'On an input of your own',
    text: 'Here it waits a little longer. A shortcut without Control does nothing while someone types elsewhere.',
    component: DirectiveExample,
    source: SOURCES['directive'],
  },
];
