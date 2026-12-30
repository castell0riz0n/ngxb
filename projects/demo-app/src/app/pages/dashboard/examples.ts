import type { Example } from '../../shared/component-page';
import { AnalyticsExample } from './examples/analytics';
import { InspectorExample } from './examples/inspector';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'analytics',
    title: 'Everything together: a tea shop',
    text: 'Press Customize, then drag, resize, add and remove widgets, change the period of the sales, undo it with Ctrl or Cmd and Z, or go back to the first layout. Each change is saved by itself on a slow server. When that is out of order, nothing is lost: people can try again.',
    component: AnalyticsExample,
    source: SOURCES['analytics'],
    wide: true,
  },
  {
    id: 'inspector',
    title: 'The layout as JSON',
    text: 'Widgets written in a template, and the layout beside them as it changes. Without an adapter, the app hears when there is something to save.',
    component: InspectorExample,
    source: SOURCES['inspector'],
    wide: true,
  },
];
