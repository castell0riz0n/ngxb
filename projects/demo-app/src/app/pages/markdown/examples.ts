import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { CodeExample } from './examples/code';
import { ContentsExample } from './examples/contents';
import { DirectionsExample } from './examples/directions';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'While you type',
    text: 'Tables, tasks and callouts are those of GitHub. HTML in the text is shown as text, and links that would run a script are only words.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'directions',
    title: 'Persian and English',
    text: 'Each paragraph, list, quote and table begins where its first letter says. Code always runs from left to right.',
    component: DirectionsExample,
    source: SOURCES['directions'],
  },
  {
    id: 'code',
    title: 'Code, formulas and your own blocks',
    text: 'The library colours no code and draws no formula itself. Give it a function of the package that you like, or a component for a language of code.',
    component: CodeExample,
    source: SOURCES['code'],
  },
  {
    id: 'contents',
    title: 'A table of contents, pictures and HTML',
    text: 'toc has the headings. With html="sanitize", the text may have HTML, as far as Angular thinks it harmless.',
    component: ContentsExample,
    source: SOURCES['contents'],
  },
];
