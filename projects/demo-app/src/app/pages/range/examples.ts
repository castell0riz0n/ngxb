import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { BubbleExample } from './examples/bubble';
import { DualExample } from './examples/dual';
import { TicksExample } from './examples/ticks';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'A filled track',
    text: 'Without the directive, Bootstrap draws no fill, because CSS cannot see the value of an input.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'bubble',
    title: 'With the value above it',
    text: 'The formatter writes the value for the bubble and for screen readers. Change the language above to see it.',
    component: BubbleExample,
    source: SOURCES['bubble'],
  },
  {
    id: 'ticks',
    title: 'With marks',
    text: 'Each option of the datalist is a mark. A label stands below it.',
    component: TicksExample,
    source: SOURCES['ticks'],
  },
  {
    id: 'dual',
    title: 'With two thumbs',
    text: 'From and to on one track. They stay two hours apart, and a press on the track moves the nearer one.',
    component: DualExample,
    source: SOURCES['dual'],
  },
];
