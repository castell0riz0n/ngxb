// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import basicSource from './examples/basic.ts' with { loader: 'text' };
import customSource from './examples/custom.ts' with { loader: 'text' };
import presetsSource from './examples/presets.ts' with { loader: 'text' };
import uploadSource from './examples/upload.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  basic: basicSource,
  custom: customSource,
  presets: presetsSource,
  upload: uploadSource,
};
