// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import serviceSource from './examples/service.ts' with { loader: 'text' };
import templateSource from './examples/template.ts' with { loader: 'text' };
import dialogSource from './examples/dialog.ts' with { loader: 'text' };
import directiveSource from './examples/directive.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  service: serviceSource,
  template: templateSource,
  dialog: dialogSource,
  directive: directiveSource,
};
