import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { SeveralExample } from './examples/several';
import { AutoplayExample } from './examples/autoplay';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'One slide at a time',
    text: 'The browser does the scrolling, so touch, wheel and trackpad work as everywhere else. The left and right arrow keys work too.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'several',
    title: 'Several at once',
    text: 'Two CSS variables say how many slides are in view, and what is between them. This one stops at its ends.',
    component: SeveralExample,
    source: SOURCES['several'],
  },
  {
    id: 'autoplay',
    title: 'By itself, with a fade',
    text: 'It waits while the mouse or the focus is on it, and stops for good once someone uses it. Always add the play and pause button.',
    component: AutoplayExample,
    source: SOURCES['autoplay'],
  },
];
