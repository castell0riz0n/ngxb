import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { ColumnsExample } from './examples/columns';
import { CompactExample } from './examples/compact';
import { CustomExample } from './examples/custom';
import { EditingExample } from './examples/editing';
import { GroupsExample } from './examples/groups';
import { LooksExample } from './examples/looks';
import { ServerExample } from './examples/server';
import { VirtualExample } from './examples/virtual';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Sort, filter and turn pages',
    text: 'Click a head to sort, and hold Shift for a second column. With the keyboard, the table is one stop for Tab: the arrows move, Enter goes into a filter and Escape comes back.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'server',
    title: 'Rows from a server',
    text: 'The grid only tells which rows it needs, also at the start, and the app loads them. The old rows stay until the new ones are there. Let the server fail to see the way back.',
    component: ServerExample,
    source: SOURCES['server'],
  },
  {
    id: 'custom',
    title: 'Cells of your own, choices and details',
    text: 'The name and the last column stay in view when the table scrolls. The choice stays when the page changes.',
    component: CustomExample,
    source: SOURCES['custom'],
  },
  {
    id: 'compact',
    title: 'Much in a small place',
    text: 'The head and the first column stay in view. For that, the grid needs a height of its own. The file has all rows, in the order on screen.',
    component: CompactExample,
    source: SOURCES['compact'],
  },
  {
    id: 'columns',
    title: 'Columns that people arrange, and totals',
    text: 'Pull the end of a head to change its width, or press twice to fit it. A right click, a long press or Shift and F10 on a head opens a menu that does the same, and moves the column. The view is one object: keep it, and the grid is the same after a reload. The totals are of all rows that pass the filters.',
    component: ColumnsExample,
    source: SOURCES['columns'],
  },
  {
    id: 'editing',
    title: 'Edit the cells',
    text: 'Click a cell, or press Enter or F2 on it. Enter writes, Escape leaves it as it was, and a field stays open when the focus goes elsewhere. The grid never changes your data: it tells what someone wrote, and revert() takes it back when a server says no. Try to empty a name.',
    component: EditingExample,
    source: SOURCES['editing'],
  },
  {
    id: 'groups',
    title: 'Groups with their totals',
    text: 'groupBy takes a field, and the rows with the same value there stand under one head. Its button closes them, and the totals stay. What else is sorted is sorted inside the groups. The head of a group is there again when it continues on the next page.',
    component: GroupsExample,
    source: SOURCES['groups'],
  },
  {
    id: 'virtual',
    title: 'Ten thousand rows without pages',
    text: 'virtualRows draws only the rows near the view, and the others when they come close. The arrow keys, Page Down and Ctrl+End go through all of them, and the total is that of all. The browser itself finds only the rows that are drawn, so turn on showSearch.',
    component: VirtualExample,
    source: SOURCES['virtual'],
  },
  {
    id: 'looks',
    title: 'Make it yours',
    text: 'Three looks of the same rows. Variables change colours and room, appearance changes the frame, and rowClass and cellClass take a function: long stays are bold, and too long ones have the colours of a warning. Never let a colour alone say something that matters.',
    component: LooksExample,
    source: SOURCES['looks'],
  },
];
