import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { LooksExample } from './examples/looks';
import { ServerClockExample } from './examples/server-clock';
import { ServiceExample } from './examples/service';
import { TemplateExample } from './examples/template';
import { TimeZonesExample } from './examples/time-zones';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Pause, resume, and load the page again',
    text: 'With a persistKey, it is kept in the browser. Start it, load the page again, and it goes on, without the time in between. While it is paused, it stays as it is.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'time-zones',
    title: 'Until a moment, anywhere',
    text: 'With Z or an offset, a text is one moment for everyone. Without, it is what the clock on the wall shows, here or in the timezone that you name.',
    component: TimeZonesExample,
    source: SOURCES['time-zones'],
  },
  {
    id: 'server-clock',
    title: 'With the clock of the server',
    text: 'The clock of a visitor can be wrong. With serverTimeOffsetMs, an offer ends for everyone when it ends on the server, here in ten minutes.',
    component: ServerClockExample,
    source: SOURCES['server-clock'],
  },
  {
    id: 'looks',
    title: 'How it looks, and what happens',
    text: 'Thresholds change its colour and are reached once each. Screen readers hear of these and of the end, and not of every second.',
    component: LooksExample,
    source: SOURCES['looks'],
  },
  {
    id: 'service',
    title: 'Several with a name',
    text: 'The BsCountdownService has countdowns that go on from page to page. bs-countdown can show them, or you only read their signals.',
    component: ServiceExample,
    source: SOURCES['service'],
  },
  {
    id: 'template',
    title: 'Your own words',
    text: 'A template has the parts, the text, the status and the threshold that was reached.',
    component: TemplateExample,
    source: SOURCES['template'],
  },
];
