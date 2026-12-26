// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import buttonSource from './examples/button.ts' with { loader: 'text' };
import directiveSource from './examples/directive.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  button: buttonSource,
  directive: directiveSource,
};
