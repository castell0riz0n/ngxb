import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { VerticalExample } from './examples/vertical';
import { LazyExample } from './examples/lazy';
import { ManualExample } from './examples/manual';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Basic',
    text: 'The arrows, Home and End move between the tabs.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'vertical',
    title: 'Vertical',
    text: 'The up and down arrows move between these.',
    component: VerticalExample,
    source: SOURCES['vertical'],
  },
  {
    id: 'lazy',
    title: 'Lazy contents',
    text: 'The second time is taken when you first open that tab.',
    component: LazyExample,
    source: SOURCES['lazy'],
  },
  {
    id: 'manual',
    title: 'Only on Enter, and from a link',
    text: 'The arrows only move. The link in the first panel opens the third one through the address.',
    component: ManualExample,
    source: SOURCES['manual'],
  },
];
