import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { CalendarsExample } from './examples/calendars';
import { OutsideExample } from './examples/outside';
import { ResourcesExample } from './examples/resources';
import { TemplateExample } from './examples/template';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Everything together',
    text: 'Click an empty place to add an event, or drag over several. Drag events, or their end. A right click shows more.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'calendars',
    title: 'Four calendars',
    text: 'The same events, with the days of a second calendar beside those of the first.',
    component: CalendarsExample,
    source: SOURCES['calendars'],
  },
  {
    id: 'resources',
    title: 'Rooms',
    text: 'The day view has a column for each room, and events move between them.',
    component: ResourcesExample,
    source: SOURCES['resources'],
  },
  {
    id: 'outside',
    title: 'Put in from outside',
    text: 'Drag a task onto a day or an hour. With the keyboard: choose the task, then a place.',
    component: OutsideExample,
    source: SOURCES['outside'],
  },
  {
    id: 'template',
    title: 'Templates, only to read',
    text: 'Events, days and the empty places of a week with contents of their own. Nothing can be moved.',
    component: TemplateExample,
    source: SOURCES['template'],
  },
];
