import type { Example } from '../../shared/component-page';
import { ChipsExample } from './examples/chips';
import { StepperExample } from './examples/stepper';
import { TogglerExample } from './examples/toggler';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'chips',
    title: 'Chips',
    text: 'Filters and guests you can remove. For chips in a field, use the combobox.',
    component: ChipsExample,
    source: SOURCES['chips'],
  },
  {
    id: 'stepper',
    title: 'Stepper',
    text: 'The class active marks the steps up to the current one. It stands upright where there is little room.',
    component: StepperExample,
    source: SOURCES['stepper'],
  },
  {
    id: 'toggler',
    title: 'Toggler',
    text: 'What Bootstrap’s Toggler does with attributes is a class binding in Angular.',
    component: TogglerExample,
    source: SOURCES['toggler'],
  },
];
