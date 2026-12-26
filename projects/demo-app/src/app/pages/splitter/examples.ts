import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { NestedExample } from './examples/nested';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'A list and what is chosen',
    text: 'Pull the bar, or give it focus and use the arrow keys, Home and End. Escape puts it back while you pull.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'nested',
    title: 'One in another',
    text: 'A splitter with the orientation vertical needs a height. It can stand in a part of another one.',
    component: NestedExample,
    source: SOURCES['nested'],
  },
];
