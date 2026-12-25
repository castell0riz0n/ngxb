import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { SnapExample } from './examples/snap';
import { ServiceExample } from './examples/service';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'With an answer',
    text: 'It closes with a value, or is dismissed with a reason: a swipe down, Escape or a press outside.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'snap',
    title: 'Three heights',
    text: 'auto is as high as the contents, half can be pulled up to the whole window and back, full fills it.',
    component: SnapExample,
    source: SOURCES['snap'],
  },
  {
    id: 'service',
    title: 'From code',
    text: 'The service shows a component or a template, and gives a promise with the answer.',
    component: ServiceExample,
    source: SOURCES['service'],
  },
];
