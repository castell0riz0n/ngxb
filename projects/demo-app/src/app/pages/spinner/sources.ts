// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import cardsSource from './examples/cards.ts' with { loader: 'text' };
import looksSource from './examples/looks.ts' with { loader: 'text' };
import pageSource from './examples/page.ts' with { loader: 'text' };
import workSource from './examples/work.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  cards: cardsSource,
  looks: looksSource,
  page: pageSource,
  work: workSource,
};
