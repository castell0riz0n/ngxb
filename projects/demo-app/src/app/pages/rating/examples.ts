import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { HalfExample } from './examples/half';
import { IconsExample } from './examples/icons';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'In a form',
    text: 'The mouse shows what a press would give. A press on the current star takes it away. The arrow keys work, too.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'half',
    title: 'Halves, and only to look at',
    text: 'With readonly, it also shows a value between the steps, such as an average.',
    component: HalfExample,
    source: SOURCES['half'],
  },
  {
    id: 'icons',
    title: 'Another icon and color',
    text: 'A template draws each icon and learns how much of it is filled. A theme class changes the color.',
    component: IconsExample,
    source: SOURCES['icons'],
  },
];
