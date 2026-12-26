import type { Example } from '../../shared/component-page';
import { TripsExample } from './examples/trips';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'trips',
    title: 'A list of trips',
    text: 'Delete all of them to see the empty list, then load them again.',
    component: TripsExample,
    source: SOURCES['trips'],
  },
];
