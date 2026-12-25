// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import basicSource from './examples/basic.ts' with { loader: 'text' };
import placementSource from './examples/placement.ts' with { loader: 'text' };
import templateSource from './examples/template.ts' with { loader: 'text' };
import disabledSource from './examples/disabled.ts' with { loader: 'text' };
import manualSource from './examples/manual.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  basic: basicSource,
  placement: placementSource,
  template: templateSource,
  disabled: disabledSource,
  manual: manualSource,
};
