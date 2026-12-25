// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import chipsSource from './examples/chips.ts' with { loader: 'text' };
import stepperSource from './examples/stepper.ts' with { loader: 'text' };
import togglerSource from './examples/toggler.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  chips: chipsSource,
  stepper: stepperSource,
  toggler: togglerSource,
};
