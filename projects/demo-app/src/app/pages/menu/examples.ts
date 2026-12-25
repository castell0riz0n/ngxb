import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { SubmenusExample } from './examples/submenus';
import { ChoicesExample } from './examples/choices';
import { FormExample } from './examples/form';
import { SplitButtonExample } from './examples/split-button';
import { ShortcutsExample } from './examples/shortcuts';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Basic',
    text: 'A button and what it can do.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'submenus',
    title: 'Submenus',
    text: 'Beside their parent, or in its place on a small window.',
    component: SubmenusExample,
    source: SOURCES['submenus'],
  },
  {
    id: 'choices',
    title: 'Items to check',
    text: 'On or off, or one of several. The menu stays open until a press outside.',
    component: ChoicesExample,
    source: SOURCES['choices'],
  },
  {
    id: 'form',
    title: 'Form',
    text: 'A form in a menu stays open while it is used.',
    component: FormExample,
    source: SOURCES['form'],
  },
  {
    id: 'split-button',
    title: 'Split button',
    text: 'The menu lines up with the whole group.',
    component: SplitButtonExample,
    source: SOURCES['split-button'],
  },
  {
    id: 'shortcuts',
    title: 'Shortcut',
    text: 'The app listens for the keys. aria-keyshortcuts tells screen readers about them.',
    component: ShortcutsExample,
    source: SOURCES['shortcuts'],
  },
];
