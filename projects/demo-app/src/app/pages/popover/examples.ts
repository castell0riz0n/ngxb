import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { PlacementExample } from './examples/placement';
import { TemplateExample } from './examples/template';
import { StaysExample } from './examples/stays';
import { HoverExample } from './examples/hover';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Basic',
    text: 'Opens with a click. Escape, another click or a press outside closes it.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'placement',
    title: 'Placement',
    text: 'Start and end follow the direction of the page.',
    component: PlacementExample,
    source: SOURCES['placement'],
  },
  {
    id: 'template',
    title: 'Template',
    text: 'The contents may hold buttons and links, which come next with Tab.',
    component: TemplateExample,
    source: SOURCES['template'],
  },
  {
    id: 'stays',
    title: 'Stays open',
    text: 'A press outside does not close this one.',
    component: StaysExample,
    source: SOURCES['stays'],
  },
  {
    id: 'hover',
    title: 'On hover',
    text: 'Opens like a tooltip, so nothing in it can be used.',
    component: HoverExample,
    source: SOURCES['hover'],
  },
];
