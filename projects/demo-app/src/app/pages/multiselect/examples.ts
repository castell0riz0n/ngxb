import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { TriggerExample } from './examples/trigger';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Several values',
    text: 'The first row chooses all that the search finds. With maxChips, one more chip tells how many are not shown.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'trigger',
    title: 'Your own summary',
    text: 'The template bsComboboxTrigger draws the chosen options in place of the chips.',
    component: TriggerExample,
    source: SOURCES['trigger'],
  },
];
