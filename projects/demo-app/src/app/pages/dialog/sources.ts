// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import basicSource from './examples/basic.ts' with { loader: 'text' };
import serviceSource from './examples/service.ts' with { loader: 'text' };
import confirmSource from './examples/confirm.ts' with { loader: 'text' };
import unsavedSource from './examples/unsaved.ts' with { loader: 'text' };
import sizesSource from './examples/sizes.ts' with { loader: 'text' };
import scrollableSource from './examples/scrollable.ts' with { loader: 'text' };
import staticSource from './examples/static.ts' with { loader: 'text' };
import nonModalSource from './examples/non-modal.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  basic: basicSource,
  service: serviceSource,
  confirm: confirmSource,
  unsaved: unsavedSource,
  sizes: sizesSource,
  scrollable: scrollableSource,
  static: staticSource,
  'non-modal': nonModalSource,
};
