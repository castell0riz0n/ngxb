// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import basicSource from './examples/basic.ts' with { loader: 'text' };
import objectsSource from './examples/objects.ts' with { loader: 'text' };
import multipleSource from './examples/multiple.ts' with { loader: 'text' };
import serverSource from './examples/server.ts' with { loader: 'text' };
import templateSource from './examples/template.ts' with { loader: 'text' };
import signalFormSource from './examples/signal-form.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  basic: basicSource,
  objects: objectsSource,
  multiple: multipleSource,
  server: serverSource,
  template: templateSource,
  'signal-form': signalFormSource,
};
