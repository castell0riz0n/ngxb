import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { FullExample } from './examples/full';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Pages of a list',
    text: 'The component only knows the numbers. The app takes the part of the list that belongs to the page.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'full',
    title: 'Everything',
    text: 'Another number of items per page, and a field to go to a page. In a narrow place only the arrows and the page itself stay.',
    component: FullExample,
    source: SOURCES['full'],
  },
];
