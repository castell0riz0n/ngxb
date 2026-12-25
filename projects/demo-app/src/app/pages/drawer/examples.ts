import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { PlacementExample } from './examples/placement';
import { NavbarExample } from './examples/navbar';
import { BesideExample } from './examples/beside';
import { ServiceExample } from './examples/service';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Basic',
    text: 'Written in the template and opened with a signal.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'placement',
    title: 'Placement',
    text: 'From any side of the window. Start and end follow the direction of the text.',
    component: PlacementExample,
    source: SOURCES['placement'],
  },
  {
    id: 'navbar',
    title: 'Navbar',
    text: 'A drawer while the navbar is narrow, and plain links once it is wide.',
    component: NavbarExample,
    source: SOURCES['navbar'],
  },
  {
    id: 'beside',
    title: 'Beside the page',
    text: 'Without a backdrop, and with a page that still scrolls.',
    component: BesideExample,
    source: SOURCES['beside'],
  },
  {
    id: 'service',
    title: 'From code',
    text: 'A component in a drawer, with typed inputs and a typed answer.',
    component: ServiceExample,
    source: SOURCES['service'],
  },
];
