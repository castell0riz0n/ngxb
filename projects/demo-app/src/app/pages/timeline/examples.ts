import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { ScalesExample } from './examples/scales';
import { VerticalExample } from './examples/vertical';
import { FeedExample } from './examples/feed';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Basic',
    text: 'Drag an item along the time or to another lane, and pull at its ends. With the keyboard: Alt and the arrow keys.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'scales',
    title: 'Scales',
    text: 'Whole months, days, or days cut into hours.',
    component: ScalesExample,
    source: SOURCES['scales'],
  },
  {
    id: 'vertical',
    title: 'Down the page',
    text: 'The lanes are side by side, and the time runs from the top.',
    component: VerticalExample,
    source: SOURCES['vertical'],
  },
  {
    id: 'feed',
    title: 'What happened',
    text: 'A list in the order of the time, on one side or on both.',
    component: FeedExample,
    source: SOURCES['feed'],
  },
];
