// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import checksSource from './examples/checks.ts' with { loader: 'text' };
import keyboardSource from './examples/keyboard.ts' with { loader: 'text' };
import setupSource from './examples/setup.ts' with { loader: 'text' };
import textsSource from './examples/texts.ts' with { loader: 'text' };
import wordsSource from './examples/words.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  setup: setupSource,
  checks: checksSource,
  texts: textsSource,
  words: wordsSource,
  keyboard: keyboardSource,
};
