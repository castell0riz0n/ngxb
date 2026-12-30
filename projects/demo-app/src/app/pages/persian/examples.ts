import type { Example } from '../../shared/component-page';
import { ChecksExample } from './examples/checks';
import { KeyboardExample } from './examples/keyboard';
import { TextsExample } from './examples/texts';
import { WordsExample } from './examples/words';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'checks',
    title: 'Is that number right?',
    text: 'Digits of any script count, and spaces and dashes do not matter. A check finds typing mistakes. It cannot tell whether a number belongs to somebody. The numbers here are made up.',
    component: ChecksExample,
    source: SOURCES['checks'],
  },
  {
    id: 'texts',
    title: 'What people type, store and find',
    text: 'bsPersianText changes the Arabic ي and ك while people type. The search finds a name however its letters and half-spaces are written.',
    component: TextsExample,
    source: SOURCES['texts'],
  },
  {
    id: 'words',
    title: 'Numbers in words, and back',
    text: 'For a cheque or a contract, and to read what people have written.',
    component: WordsExample,
    source: SOURCES['words'],
  },
  {
    id: 'keyboard',
    title: 'The wrong keyboard',
    text: 'People forget to switch. Offer what they may have meant, and let them decide.',
    component: KeyboardExample,
    source: SOURCES['keyboard'],
  },
];
