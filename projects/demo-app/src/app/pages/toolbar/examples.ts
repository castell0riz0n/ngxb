import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { DisabledExample } from './examples/disabled';
import { VerticalExample } from './examples/vertical';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Basic',
    text: 'Tab goes to the toolbar once. The arrow keys, Home and End move between its buttons.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'disabled',
    title: 'Disabled button',
    text: 'It stays in reach of the arrow keys, so that people know it is there. A press does nothing.',
    component: DisabledExample,
    source: SOURCES['disabled'],
  },
  {
    id: 'vertical',
    title: 'Vertical',
    text: 'The up and down keys move.',
    component: VerticalExample,
    source: SOURCES['vertical'],
  },
];
