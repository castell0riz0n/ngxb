import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { GroupExample } from './examples/group';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Pictures, letters and a status',
    text: 'The last one has a picture that cannot be loaded, so it falls back to the letters.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'group',
    title: 'A group',
    text: 'max shows the first ones and counts the rest. Letters stay readable with less room taken from them than Bootstrap does.',
    component: GroupExample,
    source: SOURCES['group'],
  },
];
