// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import iconsSource from './examples/icons.ts' with { loader: 'text' };
import menuSource from './examples/menu.ts' with { loader: 'text' };
import playgroundSource from './examples/playground.ts' with { loader: 'text' };
import singleSource from './examples/single.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  single: singleSource,
  menu: menuSource,
  playground: playgroundSource,
  icons: iconsSource,
};
