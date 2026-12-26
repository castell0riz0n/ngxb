import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { ServiceExample } from './examples/service';
import { ConfirmExample } from './examples/confirm';
import { UnsavedExample } from './examples/unsaved';
import { SizesExample } from './examples/sizes';
import { ScrollableExample } from './examples/scrollable';
import { StaticExample } from './examples/static';
import { NonModalExample } from './examples/non-modal';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Basic',
    text: 'Written in the template and opened with a signal.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'service',
    title: 'From code',
    text: 'A component in a dialog, with typed inputs and a typed answer.',
    component: ServiceExample,
    source: SOURCES['service'],
  },
  {
    id: 'confirm',
    title: 'Yes or no',
    text: 'One line of code, and a Promise with the answer. For danger, the focus starts at the safe button.',
    component: ConfirmExample,
    source: SOURCES['confirm'],
  },
  {
    id: 'unsaved',
    title: 'Asking before it closes',
    text: 'beforeDismiss may refuse, or ask first. Here it opens a second dialog.',
    component: UnsavedExample,
    source: SOURCES['unsaved'],
  },
  {
    id: 'sizes',
    title: 'Sizes',
    text: 'Four widths besides the normal one, and full screen.',
    component: SizesExample,
    source: SOURCES['sizes'],
  },
  {
    id: 'scrollable',
    title: 'Long contents',
    text: 'The body scrolls, and the header and footer stay in view.',
    component: ScrollableExample,
    source: SOURCES['scrollable'],
  },
  {
    id: 'static',
    title: 'Must be answered',
    text: 'Escape and a press outside only make it bounce.',
    component: StaticExample,
    source: SOURCES['static'],
  },
  {
    id: 'non-modal',
    title: 'Beside the page',
    text: 'A dialog that leaves the page usable.',
    component: NonModalExample,
    source: SOURCES['non-modal'],
  },
];
