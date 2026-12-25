import type { Example } from '../../shared/component-page';
import { BookingExample } from './examples/booking';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'booking',
    title: 'A booking in three steps',
    text: 'Change the language: the digits, signs and the direction follow, and the values stay as they are.',
    component: BookingExample,
    source: SOURCES['booking'],
  },
];
