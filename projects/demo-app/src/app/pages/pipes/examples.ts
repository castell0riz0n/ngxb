import type { Example } from '../../shared/component-page';
import { DatesExample } from './examples/dates';
import { HighlightExample } from './examples/highlight';
import { ListsExample } from './examples/lists';
import { NumbersExample } from './examples/numbers';
import { SafeHtmlExample } from './examples/safe-html';
import { TextsExample } from './examples/texts';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'dates',
    title: 'Dates, and how long something takes',
    text: 'bsDateTime takes the options of the service for date and time. bsWeek is the ISO week, or that of another calendar. bsTimeAgo only stays true with a time that goes on, so give it now.',
    component: DatesExample,
    source: SOURCES['dates'],
  },
  {
    id: 'numbers',
    title: 'Numbers, money and sizes',
    text: 'In the language of the app, or in one that you name. bsDigits changes nothing but the digits.',
    component: NumbersExample,
    source: SOURCES['numbers'],
  },
  {
    id: 'texts',
    title: 'Shorter, and in a pattern',
    text: 'bsTruncate never cuts an emoji or a letter with its marks. bsMask writes a text as the field of the same name does.',
    component: TextsExample,
    source: SOURCES['texts'],
  },
  {
    id: 'highlight',
    title: 'Mark what was found',
    text: 'Accents, capital letters and the script of digits do not matter: try zoe, or 123. HTML in the text is shown, and not run.',
    component: HighlightExample,
    source: SOURCES['highlight'],
  },
  {
    id: 'lists',
    title: 'Lists, and one or many',
    text: 'bsJoin with and or or writes a list as a sentence does. bsPlural knows the rules of each language, such as the six forms in Arabic.',
    component: ListsExample,
    source: SOURCES['lists'],
  },
  {
    id: 'safe-html',
    title: 'HTML that you trust',
    text: 'With [innerHTML] alone, Angular takes out what could be dangerous, and this drawing would be gone. bsSafeHtml switches that off. Use it only for HTML that you wrote yourself, and never for what people typed: a script in it could do all that they may do.',
    component: SafeHtmlExample,
    source: SOURCES['safe-html'],
  },
];
