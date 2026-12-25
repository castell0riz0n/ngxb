// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import basicSource from './examples/basic.ts' with { loader: 'text' };
import choiceSource from './examples/choice.ts' with { loader: 'text' };
import directiveSource from './examples/directive.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  basic: basicSource,
  choice: choiceSource,
  directive: directiveSource,
};
