import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { ProgressExample } from './examples/progress';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'One after the other',
    text: 'With linear, a step opens once all before it are valid. Going back is always possible.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'progress',
    title: 'Only to look at',
    text: 'Without buttons it tells where something is.',
    component: ProgressExample,
    source: SOURCES['progress'],
  },
];
