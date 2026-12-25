import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { ScorerExample } from './examples/scorer';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'In four parts',
    text: 'It counts the length and the kinds of characters. It does not know common passwords, so check those on the server.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'scorer',
    title: 'One bar, with your own rating',
    text: 'Here a passphrase is rated by how many words it has. A library that knows common passwords fits here too.',
    component: ScorerExample,
    source: SOURCES['scorer'],
  },
];
