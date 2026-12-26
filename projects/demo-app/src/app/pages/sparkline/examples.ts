import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { LooksExample } from './examples/looks';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Beside a number',
    text: 'With an aria-label it is an image. Without one, screen readers leave it out, so the same has to stand beside it.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'looks',
    title: 'Colours, limits and gaps',
    text: 'Its colour comes from a theme class or --ngxb-sparkline-color, its size from CSS. min and max give several the same scale. null leaves a gap.',
    component: LooksExample,
    source: SOURCES['looks'],
  },
];
