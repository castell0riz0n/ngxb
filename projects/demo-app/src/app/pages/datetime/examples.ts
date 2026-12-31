import type { Example } from '../../shared/component-page';
import { BusinessExample } from './examples/business';
import { CalendarsExample } from './examples/calendars';
import { DiffExample } from './examples/diff';
import { RelativeExample } from './examples/relative';
import { SummerTimeExample } from './examples/summer-time';
import { WeekExample } from './examples/week';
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
    id: 'week',
    title: 'The week, the weekday and the rest of a day',
    text: 'The first of January 2027 is still in week 53 of 2026, so a week comes with its year. Weeks follow ISO 8601 where they begin on Monday. For other countries, set firstDayOfWeek and minimalDays.',
    component: WeekExample,
    source: SOURCES['week'],
  },
  {
    id: 'diff',
    title: 'How old, and from when to when',
    text: 'diff counts whole units between two dates. startOf and endOf give the first and the last moment of a week, month, quarter or year.',
    component: DiffExample,
    source: SOURCES['diff'],
  },
  {
    id: 'business',
    title: 'Business days',
    text: 'They are neither weekends nor holidays. Which days are off stands in the settings, or in the call.',
    component: BusinessExample,
    source: SOURCES['business'],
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
