// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import basicSource from './examples/basic.ts' with { loader: 'text' };
import circularSource from './examples/circular.ts' with { loader: 'text' };
import stackedSource from './examples/stacked.ts' with { loader: 'text' };
import unknownSource from './examples/unknown.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  basic: basicSource,
  circular: circularSource,
  stacked: stackedSource,
  unknown: unknownSource,
};
