// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import basicSource from './examples/basic.ts' with { loader: 'text' };
import verticalSource from './examples/vertical.ts' with { loader: 'text' };
import lazySource from './examples/lazy.ts' with { loader: 'text' };
import manualSource from './examples/manual.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  basic: basicSource,
  vertical: verticalSource,
  lazy: lazySource,
  manual: manualSource,
};
