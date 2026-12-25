import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { LocaleExample } from './examples/locale';
import { DirectiveExample } from './examples/directive';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'With buttons',
    text: 'The arrow keys and a held button go on step by step, and stop at min and max.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'locale',
    title: 'Four languages, one value',
    text: 'Type or paste in any of them. Persian, Arabic and Latin digits are understood everywhere.',
    component: LocaleExample,
    source: SOURCES['locale'],
  },
  {
    id: 'directive',
    title: 'On an input of your own',
    text: 'In an input group and a reactive form. A number above max is an error, but stays as it was typed.',
    component: DirectiveExample,
    source: SOURCES['directive'],
  },
];
