import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { PlacementExample } from './examples/placement';
import { TemplateExample } from './examples/template';
import { DisabledExample } from './examples/disabled';
import { ManualExample } from './examples/manual';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Basic',
    text: 'Move the mouse onto the button, or go there with Tab.',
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
    text: 'The contents may be a template, which stays current while it shows.',
    component: TemplateExample,
    source: SOURCES['template'],
  },
  {
    id: 'disabled',
    title: 'Disabled button',
    text: 'A disabled button hears nothing, so the tooltip goes on an element around it.',
    component: DisabledExample,
    source: SOURCES['disabled'],
  },
  {
    id: 'manual',
    title: 'From code',
    text: 'Only opens when the code says so.',
    component: ManualExample,
    source: SOURCES['manual'],
  },
];
