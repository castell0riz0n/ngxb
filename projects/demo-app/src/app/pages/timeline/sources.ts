// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import basicSource from './examples/basic.ts' with { loader: 'text' };
import scalesSource from './examples/scales.ts' with { loader: 'text' };
import verticalSource from './examples/vertical.ts' with { loader: 'text' };
import feedSource from './examples/feed.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  basic: basicSource,
  scales: scalesSource,
  vertical: verticalSource,
  feed: feedSource,
};
