// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import basicSource from './examples/basic.ts' with { loader: 'text' };
import folderSource from './examples/folder.ts' with { loader: 'text' };
import formSource from './examples/form.ts' with { loader: 'text' };
import picturesSource from './examples/pictures.ts' with { loader: 'text' };
import sendingSource from './examples/sending.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  basic: basicSource,
  folder: folderSource,
  form: formSource,
  pictures: picturesSource,
  sending: sendingSource,
};
