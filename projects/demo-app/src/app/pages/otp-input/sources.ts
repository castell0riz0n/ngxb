// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import basicSource from './examples/basic.ts' with { loader: 'text' };
import charactersSource from './examples/characters.ts' with { loader: 'text' };
import formsSource from './examples/forms.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  basic: basicSource,
  characters: charactersSource,
  forms: formsSource,
};
