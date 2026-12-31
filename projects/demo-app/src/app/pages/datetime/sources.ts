// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import businessSource from './examples/business.ts' with { loader: 'text' };
import calendarsSource from './examples/calendars.ts' with { loader: 'text' };
import diffSource from './examples/diff.ts' with { loader: 'text' };
import relativeSource from './examples/relative.ts' with { loader: 'text' };
import summerTimeSource from './examples/summer-time.ts' with { loader: 'text' };
import weekSource from './examples/week.ts' with { loader: 'text' };
import zonesSource from './examples/zones.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  zones: zonesSource,
  week: weekSource,
  diff: diffSource,
  business: businessSource,
  calendars: calendarsSource,
  relative: relativeSource,
  'summer-time': summerTimeSource,
};
