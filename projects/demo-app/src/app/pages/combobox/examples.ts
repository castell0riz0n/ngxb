import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { ObjectsExample } from './examples/objects';
import { MultipleExample } from './examples/multiple';
import { ServerExample } from './examples/server';
import { TemplateExample } from './examples/template';
import { SignalFormExample } from './examples/signal-form';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'A choice from a list',
    text: 'Without search, multiple or allowCustom it is a button.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'objects',
    title: 'Search, and options that are objects',
    text: 'optionLabel says what to show, and optionValue what to store. The search ignores case and accents, and treats Arabic and Persian letters and digits as the same.',
    component: ObjectsExample,
    source: SOURCES['objects'],
  },
  {
    id: 'multiple',
    title: 'Several values',
    text: 'Each value becomes a chip. The left and right arrows move through the chips, and Delete removes one. With allowCustom, Enter adds the text that was typed.',
    component: MultipleExample,
    source: SOURCES['multiple'],
  },
  {
    id: 'server',
    title: 'Options from a server',
    text: 'Turn the filter off and change the options yourself. A chosen value keeps its label after its option is gone.',
    component: ServerExample,
    source: SOURCES['server'],
  },
  {
    id: 'template',
    title: 'Your own options',
    text: 'A template draws each option. The field itself shows optionLabel.',
    component: TemplateExample,
    source: SOURCES['template'],
  },
  {
    id: 'signal-form',
    title: 'In a form',
    text: 'It works in signal, reactive and template-driven forms. Set showInvalid yourself to show the red border.',
    component: SignalFormExample,
    source: SOURCES['signal-form'],
  },
];
