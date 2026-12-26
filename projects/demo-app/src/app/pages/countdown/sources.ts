// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import basicSource from './examples/basic.ts' with { loader: 'text' };
import looksSource from './examples/looks.ts' with { loader: 'text' };
import serviceSource from './examples/service.ts' with { loader: 'text' };
import serverClockSource from './examples/server-clock.ts' with { loader: 'text' };
import templateSource from './examples/template.ts' with { loader: 'text' };
import timeZonesSource from './examples/time-zones.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  basic: basicSource,
  'time-zones': timeZonesSource,
  'server-clock': serverClockSource,
  looks: looksSource,
  service: serviceSource,
  template: templateSource,
};
