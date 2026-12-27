// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import datesSource from './examples/dates.ts' with { loader: 'text' };
import highlightSource from './examples/highlight.ts' with { loader: 'text' };
import listsSource from './examples/lists.ts' with { loader: 'text' };
import numbersSource from './examples/numbers.ts' with { loader: 'text' };
import safeHtmlSource from './examples/safe-html.ts' with { loader: 'text' };
import textsSource from './examples/texts.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  dates: datesSource,
  numbers: numbersSource,
  texts: textsSource,
  highlight: highlightSource,
  lists: listsSource,
  'safe-html': safeHtmlSource,
};
