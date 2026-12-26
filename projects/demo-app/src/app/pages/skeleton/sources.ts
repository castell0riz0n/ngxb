// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import listSource from './examples/list.ts' with { loader: 'text' };
import shapesSource from './examples/shapes.ts' with { loader: 'text' };
import tableSource from './examples/table.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  list: listSource,
  shapes: shapesSource,
  table: tableSource,
};
