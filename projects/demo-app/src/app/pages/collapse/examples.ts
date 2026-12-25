import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { HorizontalExample } from './examples/horizontal';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Basic',
    text: 'The button says whether it is open, also to screen readers.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'horizontal',
    title: 'Horizontal',
    text: 'Slides to the side. Its contents have a width of their own.',
    component: HorizontalExample,
    source: SOURCES['horizontal'],
  },
];
