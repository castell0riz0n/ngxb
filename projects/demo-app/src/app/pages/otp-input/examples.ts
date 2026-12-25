import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { CharactersExample } from './examples/characters';
import { FormsExample } from './examples/forms';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'A code from a message',
    text: 'Paste it, type it, or let the browser fill it in. Persian and Arabic digits are turned into 0 to 9.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'characters',
    title: 'Letters, and dots',
    text: 'The dots only hide what is drawn. The input itself still holds the text.',
    component: CharactersExample,
    source: SOURCES['characters'],
  },
  {
    id: 'forms',
    title: 'In a form',
    text: 'Works with reactive, template-driven and signal forms.',
    component: FormsExample,
    source: SOURCES['forms'],
  },
];
