import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { OnceExample } from './examples/once';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'One part after the other',
    text: '[bsTourAnchor] names an element, and the steps use that name. Escape or Skip ends the tour, and focus goes back to where it was.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'once',
    title: 'Only once, and for what is not there yet',
    text: 'With an id and once, people who have seen it get no tour. before brings the target onto the page, also with a navigation, and the step waits for it up to three seconds. A step whose target does not come is left out.',
    component: OnceExample,
    source: SOURCES['once'],
  },
];
