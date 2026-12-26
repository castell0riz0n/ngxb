import type { Example } from '../../shared/component-page';
import { AppearanceExample } from './examples/appearance';
import { ClassesExample } from './examples/classes';
import { OwnExample } from './examples/own';
import { PrecedenceExample } from './examples/precedence';
import { TemplatesExample } from './examples/templates';
import { VariablesExample } from './examples/variables';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'precedence',
    title: 'What wins',
    text: 'An input or a template wins over the nearest settings, those win over the ones of the app, and all of them over the variables and the theme.',
    component: PrecedenceExample,
    source: SOURCES['precedence'],
  },
  {
    id: 'variables',
    title: 'CSS variables',
    text: 'Those of the library begin with --ngxb-, and those of Bootstrap with --bs-. Set them on the component, on any element around it, or on :root for the whole app.',
    component: VariablesExample,
    source: SOURCES['variables'],
  },
  {
    id: 'classes',
    title: 'Classes for the parts',
    text: 'panelClass is for what opens, itemClass for each thing in it, and headerClass and bodyClass for these parts. They take the classes of Bootstrap, or your own from a global stylesheet.',
    component: ClassesExample,
    source: SOURCES['classes'],
  },
  {
    id: 'templates',
    title: 'Templates',
    text: 'What a class cannot do, a template can. Its variables have types, and the keyboard and the names for screen readers stay as they were.',
    component: TemplatesExample,
    source: SOURCES['templates'],
  },
  {
    id: 'appearance',
    title: 'More, less, or nothing',
    text: 'With unstyled, a component only keeps what it needs to work: its place, the keyboard, and what it tells screen readers. Everything else comes from your own classes.',
    component: AppearanceExample,
    source: SOURCES['appearance'],
  },
  {
    id: 'own',
    title: 'The same for your own components',
    text: 'bsSlot gives a part of your component classes from its input or from the settings. BS_APPEARANCE hands an appearance on to all that is inside.',
    component: OwnExample,
    source: SOURCES['own'],
  },
];
