// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import basicSource from './examples/basic.ts' with { loader: 'text' };
import calendarsSource from './examples/calendars.ts' with { loader: 'text' };
import outsideSource from './examples/outside.ts' with { loader: 'text' };
import resourcesSource from './examples/resources.ts' with { loader: 'text' };
import templateSource from './examples/template.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  basic: basicSource,
  calendars: calendarsSource,
  outside: outsideSource,
  resources: resourcesSource,
  template: templateSource,
};
