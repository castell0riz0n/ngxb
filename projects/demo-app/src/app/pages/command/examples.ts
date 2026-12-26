import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { RowsExample } from './examples/rows';
import { ServerExample } from './examples/server';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Commands of an app',
    text: 'Press the shortcut or the button, type a few letters, and press Enter. Words of the name and the keywords count, in any order: try “size” or “let new”.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'server',
    title: 'Searched on a server',
    text: 'With filtered, it shows what the app gives it. Listen to query, and set loading while the answer is on its way.',
    component: ServerExample,
    source: SOURCES['server'],
  },
  {
    id: 'rows',
    title: 'Rows of your own',
    text: 'A template draws each row. It gets the command, what was typed, and whether the arrow keys are on it.',
    component: RowsExample,
    source: SOURCES['rows'],
  },
];
