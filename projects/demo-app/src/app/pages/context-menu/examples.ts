import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { ServiceExample } from './examples/service';
import { SheetExample } from './examples/sheet';
import { TemplateExample } from './examples/template';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Items',
    text: 'One list of items for several files. A function makes it, so that it can tell what is on.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'template',
    title: 'Template',
    text: 'With the parts of a menu, and what the menu was opened for.',
    component: TemplateExample,
    source: SOURCES['template'],
  },
  {
    id: 'service',
    title: 'From code',
    text: 'A drawing has no elements inside it, so it works out itself what was meant.',
    component: ServiceExample,
    source: SOURCES['service'],
  },
  {
    id: 'sheet',
    title: 'A sheet on a phone',
    text: 'In a window under 768px, a long press opens a sheet at the bottom.',
    component: SheetExample,
    source: SOURCES['sheet'],
  },
];
