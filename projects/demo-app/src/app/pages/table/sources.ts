// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import basicSource from './examples/basic.ts' with { loader: 'text' };
import columnsSource from './examples/columns.ts' with { loader: 'text' };
import compactSource from './examples/compact.ts' with { loader: 'text' };
import customSource from './examples/custom.ts' with { loader: 'text' };
import editingSource from './examples/editing.ts' with { loader: 'text' };
import groupsSource from './examples/groups.ts' with { loader: 'text' };
import looksSource from './examples/looks.ts' with { loader: 'text' };
import serverSource from './examples/server.ts' with { loader: 'text' };
import virtualSource from './examples/virtual.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  basic: basicSource,
  server: serverSource,
  custom: customSource,
  compact: compactSource,
  looks: looksSource,
  columns: columnsSource,
  editing: editingSource,
  groups: groupsSource,
  virtual: virtualSource,
};
