import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { KeepExample } from './examples/keep';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'A nav that never wraps',
    text: 'Move the slider. What does not fit goes into the menu, and comes back when there is room.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'keep',
    title: 'Items that always stay',
    text: 'Put .nav-overflow-keep on an item to keep it in view. Items with a menu of their own always stay.',
    component: KeepExample,
    source: SOURCES['keep'],
  },
];
