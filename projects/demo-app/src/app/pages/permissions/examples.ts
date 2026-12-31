import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Draw only what is allowed',
    text: 'The app tells BsPermissionService what people may do, and *bsCan follows. Of several permissions one is enough, unless all: true stands behind them. What stands behind else is drawn for the others.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
];
