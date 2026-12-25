// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import basicSource from './examples/basic.ts' with { loader: 'text' };
import bubbleSource from './examples/bubble.ts' with { loader: 'text' };
import dualSource from './examples/dual.ts' with { loader: 'text' };
import ticksSource from './examples/ticks.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  basic: basicSource,
  bubble: bubbleSource,
  dual: dualSource,
  ticks: ticksSource,
};
