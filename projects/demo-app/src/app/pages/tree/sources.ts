// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import basicSource from './examples/basic.ts' with { loader: 'text' };
import checkboxesSource from './examples/checkboxes.ts' with { loader: 'text' };
import lazySource from './examples/lazy.ts' with { loader: 'text' };
import selectSource from './examples/select.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  basic: basicSource,
  checkboxes: checkboxesSource,
  lazy: lazySource,
  select: selectSource,
};
