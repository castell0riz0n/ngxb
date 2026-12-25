import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { TemplateExample } from './examples/template';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'A text with proposals',
    text: 'The value is the text itself, letter by letter, and an empty field is an empty string.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'template',
    title: 'Your own proposals',
    text: 'A template draws each of them, and bsHighlight marks what was typed.',
    component: TemplateExample,
    source: SOURCES['template'],
  },
];
