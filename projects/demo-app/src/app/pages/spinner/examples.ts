import type { Example } from '../../shared/component-page';
import { CardsExample } from './examples/cards';
import { LooksExample } from './examples/looks';
import { PageExample } from './examples/page';
import { WorkExample } from './examples/work';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'page',
    title: 'Over the page',
    text: 'Shown from code. The text is a function, so it changes while the spinner is there. It goes by itself after three seconds.',
    component: PageExample,
    source: SOURCES['page'],
  },
  {
    id: 'cards',
    title: 'Over a part',
    text: 'Each part listens to its own name. The first one needs two pieces of work, and stays covered until both are done.',
    component: CardsExample,
    source: SOURCES['cards'],
  },
  {
    id: 'work',
    title: 'As long as the work takes',
    text: 'withSpinner takes a Promise or an Observable, and hides the spinner also after an error. With a delay, quick work does not make it flash.',
    component: WorkExample,
    source: SOURCES['work'],
  },
  {
    id: 'looks',
    title: 'Other looks',
    text: 'With a boolean, it needs no service. The type, the size and the color can also be set for the whole app.',
    component: LooksExample,
    source: SOURCES['looks'],
  },
];
