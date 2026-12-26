import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { CircularExample } from './examples/circular';
import { StackedExample } from './examples/stacked';
import { UnknownExample } from './examples/unknown';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Where the number stands',
    text: 'At the end, above, or in the bar, which cuts it off while the bar is short. It is written in the language of the page.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'stacked',
    title: 'Several in one bar',
    text: 'Each is as wide as its value, and has a name of its own for screen readers.',
    component: StackedExample,
    source: SOURCES['stacked'],
  },
  {
    id: 'circular',
    title: 'A ring',
    text: 'The status gives it a color, and a sign when it has ended. What you put into the tag takes the place of the number.',
    component: CircularExample,
    source: SOURCES['circular'],
  },
  {
    id: 'unknown',
    title: 'Nobody knows how long it takes',
    text: 'With null as the value, the bar and the ring move, and screen readers hear no number.',
    component: UnknownExample,
    source: SOURCES['unknown'],
  },
];
