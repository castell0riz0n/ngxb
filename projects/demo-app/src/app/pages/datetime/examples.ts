import type { Example } from '../../shared/component-page';
import { CalendarsExample } from './examples/calendars';
import { RelativeExample } from './examples/relative';
import { SummerTimeExample } from './examples/summer-time';
import { ZonesExample } from './examples/zones';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'zones',
    title: 'One moment, many clocks',
    text: 'fromTimezoneToUtc reads what clocks show somewhere. format and toLocalIso write the moment as others see it.',
    component: ZonesExample,
    source: SOURCES['zones'],
  },
  {
    id: 'calendars',
    title: 'One day in five calendars',
    text: 'convertCalendar gives year, month and day. Give them back to the service, and it knows what they count in. Umm al-Qura is the calendar of Saudi Arabia.',
    component: CalendarsExample,
    source: SOURCES['calendars'],
  },
  {
    id: 'relative',
    title: 'How long ago',
    text: 'With now, a signal that goes on each minute, these texts stay true while people read.',
    component: RelativeExample,
    source: SOURCES['relative'],
  },
  {
    id: 'summer-time',
    title: 'The night when clocks go forward',
    text: 'A day later is the same time on the clock, and 24 hours later is not. The 29th of March 2026 has 23 hours in Berlin.',
    component: SummerTimeExample,
    source: SOURCES['summer-time'],
  },
];
