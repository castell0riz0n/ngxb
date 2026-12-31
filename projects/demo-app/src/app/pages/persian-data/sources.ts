// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import provincesSource from './examples/provinces.ts' with { loader: 'text' };
import holidaysSource from './examples/holidays.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  provinces: provincesSource,
  holidays: holidaysSource,
};
