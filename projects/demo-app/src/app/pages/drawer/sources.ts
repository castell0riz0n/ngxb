// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import basicSource from './examples/basic.ts' with { loader: 'text' };
import placementSource from './examples/placement.ts' with { loader: 'text' };
import navbarSource from './examples/navbar.ts' with { loader: 'text' };
import besideSource from './examples/beside.ts' with { loader: 'text' };
import serviceSource from './examples/service.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  basic: basicSource,
  placement: placementSource,
  navbar: navbarSource,
  beside: besideSource,
  service: serviceSource,
};
