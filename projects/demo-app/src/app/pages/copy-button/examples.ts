import type { Example } from '../../shared/component-page';
import { ButtonExample } from './examples/button';
import { DirectiveExample } from './examples/directive';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'button',
    title: 'A button with an icon',
    text: 'The icon turns into a check mark for two seconds. Screen readers hear "Copied".',
    component: ButtonExample,
    source: SOURCES['button'],
  },
  {
    id: 'directive',
    title: 'On your own button',
    text: 'The directive tells whether it was just copied, for the text of the button or a tooltip.',
    component: DirectiveExample,
    source: SOURCES['directive'],
  },
];
