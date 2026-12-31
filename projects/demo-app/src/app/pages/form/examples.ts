import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { GroupsExample } from './examples/groups';
import { ServerExample } from './examples/server';
import { SummaryExample } from './examples/summary';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Fields and their errors',
    text: 'A field ties its label, help and message to the control. Press Book: all messages show, and you are at the first wrong field. This one is of Signal Forms.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'summary',
    title: 'With a summary',
    text: 'Now Book brings you to the summary, and each entry in it leads to its field. The list gets shorter while you correct. An error of two fields together stands there, too. This one is a reactive form.',
    component: SummaryExample,
    source: SOURCES['summary'],
  },
  {
    id: 'groups',
    title: 'Radio buttons and check boxes',
    text: 'Several options are one field, and screen readers hear them as a group with its label. The message waits until you have left the whole group. “At least one” is an error of all check boxes together.',
    component: GroupsExample,
    source: SOURCES['groups'],
  },
  {
    id: 'server',
    title: 'What a server refuses',
    text: 'The answer comes later, and you are brought to the field all the same.',
    component: ServerExample,
    source: SOURCES['server'],
  },
];
