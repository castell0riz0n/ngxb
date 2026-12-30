// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import analyticsSource from './examples/analytics.ts' with { loader: 'text' };
import inspectorSource from './examples/inspector.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  analytics: analyticsSource,
  inspector: inspectorSource,
};
