import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { CheckboxesExample } from './examples/checkboxes';
import { LazyExample } from './examples/lazy';
import { SelectExample } from './examples/select';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Basic',
    text: 'The right arrow opens a place and then goes into it, the left arrow does the opposite. In right to left it is the other way round.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'checkboxes',
    title: 'Check boxes',
    text: 'A press on a row only checks it, one on the arrow only opens it. Checking a parent leaves its children as they are.',
    component: CheckboxesExample,
    source: SOURCES['checkboxes'],
  },
  {
    id: 'lazy',
    title: 'Loading on demand',
    text: 'The months come when you first open a year. The first try of 2026 fails.',
    component: LazyExample,
    source: SOURCES['lazy'],
  },
  {
    id: 'select',
    title: 'As a field in a form',
    text: 'bs-tree-select opens the tree below a field, at what is chosen. With multiple it stays open, and shows the choice as chips. With search it finds nodes at any depth, and shows them where they are.',
    component: SelectExample,
    source: SOURCES['select'],
  },
];
