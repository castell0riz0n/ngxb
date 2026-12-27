// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import autoFocusSource from './examples/auto-focus.ts' with { loader: 'text' };
import clickOutsideSource from './examples/click-outside.ts' with { loader: 'text' };
import clicksSource from './examples/clicks.ts' with { loader: 'text' };
import fieldsSource from './examples/fields.ts' with { loader: 'text' };
import lazyImgSource from './examples/lazy-img.ts' with { loader: 'text' };
import observersSource from './examples/observers.ts' with { loader: 'text' };
import scrollShadowSource from './examples/scroll-shadow.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  'click-outside': clickOutsideSource,
  'auto-focus': autoFocusSource,
  clicks: clicksSource,
  fields: fieldsSource,
  observers: observersSource,
  'scroll-shadow': scrollShadowSource,
  'lazy-img': lazyImgSource,
};
