import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { GroupsExample } from './examples/groups';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'A choice that can be taken back',
    text: 'With clearable, a button empties the field and the value is null again.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'groups',
    title: 'Groups and a search',
    text: 'groupBy gives the name of the group for each option. The search is in the menu, so the field stays a button.',
    component: GroupsExample,
    source: SOURCES['groups'],
  },
];
