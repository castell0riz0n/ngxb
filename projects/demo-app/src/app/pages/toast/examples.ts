import type { Example } from '../../shared/component-page';
import { ServiceExample } from './examples/service';
import { TemplateExample } from './examples/template';
import { DialogExample } from './examples/dialog';
import { DirectiveExample } from './examples/directive';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'service',
    title: 'From code',
    text: 'Move the mouse onto a toast to keep it.',
    component: ServiceExample,
    source: SOURCES['service'],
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
