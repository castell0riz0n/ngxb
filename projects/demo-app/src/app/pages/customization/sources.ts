// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import appearanceSource from './examples/appearance.ts' with { loader: 'text' };
import classesSource from './examples/classes.ts' with { loader: 'text' };
import ownSource from './examples/own.ts' with { loader: 'text' };
import precedenceSource from './examples/precedence.ts' with { loader: 'text' };
import templatesSource from './examples/templates.ts' with { loader: 'text' };
import variablesSource from './examples/variables.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  precedence: precedenceSource,
  variables: variablesSource,
  classes: classesSource,
  templates: templatesSource,
  appearance: appearanceSource,
  own: ownSource,
};
