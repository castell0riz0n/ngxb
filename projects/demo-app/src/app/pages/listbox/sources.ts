// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import basicSource from './examples/basic.ts' with { loader: 'text' };
import multipleSource from './examples/multiple.ts' with { loader: 'text' };
import groupsSource from './examples/groups.ts' with { loader: 'text' };
import horizontalSource from './examples/horizontal.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  basic: basicSource,
  multiple: multipleSource,
  groups: groupsSource,
  horizontal: horizontalSource,
};
