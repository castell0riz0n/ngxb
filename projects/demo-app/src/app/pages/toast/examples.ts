import type { Example } from '../../shared/component-page';
import { ServiceExample } from './examples/service';
import { KindsExample } from './examples/kinds';
import { PlacementExample } from './examples/placement';
import { PileExample } from './examples/pile';
import { TemplateExample } from './examples/template';
import { DialogExample } from './examples/dialog';
import { DirectiveExample } from './examples/directive';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'service',
    title: 'From code',
    text: 'Move the mouse onto a toast to keep it, or push it out to the side.',
    component: ServiceExample,
    source: SOURCES['service'],
  },
  {
    id: 'kinds',
    title: 'Kinds',
    text: 'Colour, an icon, a bar for the time that is left, and a button.',
    component: KindsExample,
    source: SOURCES['kinds'],
  },
  {
    id: 'placement',
    title: 'Placement',
    text: 'Each corner has its own. They come from the nearest edge, also from right to left.',
    component: PlacementExample,
    source: SOURCES['placement'],
  },
  {
    id: 'pile',
    title: 'Pile',
    text: 'The pile spreads out for the mouse or the keyboard. A fourth message waits until one of three has gone.',
    component: PileExample,
    source: SOURCES['pile'],
  },
  {
    id: 'template',
    title: 'Template',
    text: 'With an action of your own.',
    component: TemplateExample,
    source: SOURCES['template'],
  },
  {
    id: 'dialog',
    title: 'In a dialog',
    text: 'A toast can be read and closed while a modal dialog is open.',
    component: DialogExample,
    source: SOURCES['dialog'],
  },
  {
    id: 'directive',
    title: 'In the page',
    text: 'A toast in your own template shows where you put it.',
    component: DirectiveExample,
    source: SOURCES['directive'],
  },
];
