import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'With its strength and rules',
    text: 'Sending the form hides the password again, so that the browser does not remember it as ordinary text.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
];
