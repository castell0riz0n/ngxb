import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { BoardExample } from './examples/board';
import { HorizontalExample } from './examples/horizontal';
import { RevertExample } from './examples/revert';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'What comes first',
    text: 'Pull a handle. Or press Space on it, move the item with the arrow keys, and press Space again. Or click one handle and then the one where the item should go.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'horizontal',
    title: 'Side by side',
    text: 'With the orientation horizontal, in both directions. What is in the way of the pointer scrolls. Items that are objects need an itemLabel for screen readers.',
    component: HorizontalExample,
    source: SOURCES['horizontal'],
  },
  {
    id: 'revert',
    title: 'Refuse and undo',
    text: 'moved tells of each move once, and its revert() puts the item back.',
    component: RevertExample,
    source: SOURCES['revert'],
  },
  {
    id: 'board',
    title: 'Between lists',
    text: 'Lists with the same group give items to each other. With the keyboard, the arrows to the sides go to the next list. The columns can be sorted, too, and “Done” takes only what has an owner.',
    component: BoardExample,
    source: SOURCES['board'],
  },
];
