import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { LocaleExample } from './examples/locale';
import { DirectiveExample } from './examples/directive';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'With a list of times',
    text: 'The arrow keys go on in steps, Alt and the arrow down opens the list. Any minute can be typed.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'locale',
    title: 'Three languages, one value',
    text: 'The language says whether a day has twice twelve hours. hourCycle says it instead.',
    component: LocaleExample,
    source: SOURCES['locale'],
  },
  {
    id: 'directive',
    title: 'On an input of your own',
    text: 'In a reactive form. Type 18 or soon: what is no time stays in the field, and is an error.',
    component: DirectiveExample,
    source: SOURCES['directive'],
  },
];
