import type { Example } from '../../shared/component-page';
import { PaneExample } from './examples/pane';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'pane',
    title: 'A part that scrolls',
    text: 'The last section is too short to come to the top. Its link is still marked when you click it, or when you scroll to the end.',
    component: PaneExample,
    source: SOURCES['pane'],
  },
];
