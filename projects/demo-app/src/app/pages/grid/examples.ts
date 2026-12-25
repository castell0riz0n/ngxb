import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { SelectionExample } from './examples/selection';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Fields and links',
    text: 'Tab reaches the table once, the arrows move in it. Enter or a digit starts to edit the seats, and Enter or Escape ends it.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'selection',
    title: 'Choosing cells',
    text: 'Enter or Space chooses a seat, Shift and Space a whole row, Ctrl and Space a column.',
    component: SelectionExample,
    source: SOURCES['selection'],
  },
];
