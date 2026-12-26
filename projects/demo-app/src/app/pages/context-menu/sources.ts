// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import basicSource from './examples/basic.ts' with { loader: 'text' };
import templateSource from './examples/template.ts' with { loader: 'text' };
import serviceSource from './examples/service.ts' with { loader: 'text' };
import sheetSource from './examples/sheet.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  basic: basicSource,
  template: templateSource,
  service: serviceSource,
  sheet: sheetSource,
};
