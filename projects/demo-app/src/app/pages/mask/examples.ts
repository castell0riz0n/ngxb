import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { FormExample } from './examples/form';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'A phone and a plate',
    text: 'Spaces and other signs come by themselves. Persian and Arabic digits become Latin ones.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'form',
    title: 'In a form',
    text: 'A text that is started but not complete is the error bsMask. Leave the field to see it.',
    component: FormExample,
    source: SOURCES['form'],
  },
];
