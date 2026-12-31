import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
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
    id: 'server',
    title: 'What a server refuses',
    text: 'The answer comes later, and you are brought to the field all the same.',
    component: ServerExample,
    source: SOURCES['server'],
  },
];
