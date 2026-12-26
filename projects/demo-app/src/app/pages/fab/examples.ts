import type { Example } from '../../shared/component-page';
import { IconsExample } from './examples/icons';
import { MenuExample } from './examples/menu';
import { PlaygroundExample } from './examples/playground';
import { SingleExample } from './examples/single';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'single',
    title: 'One button',
    text: 'Its colours and sizes are those of Bootstrap. In a box that is position-relative, scope="container" keeps it there.',
    component: SingleExample,
    source: SOURCES['single'],
  },
  {
    id: 'menu',
    title: 'A menu of actions',
    text: 'A click opens it, the arrow keys go through it, and Escape closes it. The button turns by itself, from a plus to a cross. In a narrow window it is a sheet at the bottom.',
    component: MenuExample,
    source: SOURCES['menu'],
  },
  {
    id: 'playground',
    title: 'Everywhere and in every way',
    text: 'In the window or in the box, in both directions of text. Without room, the actions go to the other side.',
    component: PlaygroundExample,
    source: SOURCES['playground'],
  },
  {
    id: 'icons',
    title: 'Icons of your own, and from outside',
    text: 'bsFabIcon shows one thing while it is open and another while it is closed. [(open)] opens it from anywhere.',
    component: IconsExample,
    source: SOURCES['icons'],
  },
];
