import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { SuggestionsExample } from './examples/suggestions';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Free texts',
    text: 'It needs no options. Backspace in the empty field goes to the last chip, and once more removes it.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'suggestions',
    title: 'With proposals',
    text: 'The list proposes some, but any other text is taken as well.',
    component: SuggestionsExample,
    source: SOURCES['suggestions'],
  },
];
