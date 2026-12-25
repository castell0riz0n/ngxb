import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { SeveralExample } from './examples/several';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'One at a time',
    text: 'Items with the same name close each other.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'several',
    title: 'Several',
    text: 'Without a name, any number may be open, and your code can set them.',
    component: SeveralExample,
    source: SOURCES['several'],
  },
];
