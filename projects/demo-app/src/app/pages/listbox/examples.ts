import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { MultipleExample } from './examples/multiple';
import { GroupsExample } from './examples/groups';
import { HorizontalExample } from './examples/horizontal';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Basic',
    text: 'The arrow keys move. Space, Enter or a click chooses, and a second one takes it back. Typing goes to an option that starts like that.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'multiple',
    title: 'Several, in a form',
    text: 'With multi, the value is an array. Shift with an arrow key chooses on the way, and Ctrl+A chooses all.',
    component: MultipleExample,
    source: SOURCES['multiple'],
  },
  {
    id: 'groups',
    title: 'Groups',
    text: 'An element with role="group" around the options that belong together.',
    component: GroupsExample,
    source: SOURCES['groups'],
  },
  {
    id: 'horizontal',
    title: 'Horizontal',
    text: 'The left and right arrow keys move, and follow the direction of the text.',
    component: HorizontalExample,
    source: SOURCES['horizontal'],
  },
];
