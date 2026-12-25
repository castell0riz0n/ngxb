// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import basicSource from './examples/basic.ts' with { loader: 'text' };
import submenusSource from './examples/submenus.ts' with { loader: 'text' };
import choicesSource from './examples/choices.ts' with { loader: 'text' };
import formSource from './examples/form.ts' with { loader: 'text' };
import splitButtonSource from './examples/split-button.ts' with { loader: 'text' };
import shortcutsSource from './examples/shortcuts.ts' with { loader: 'text' };
import sheetSource from './examples/sheet.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  basic: basicSource,
  submenus: submenusSource,
  choices: choicesSource,
  form: formSource,
  'split-button': splitButtonSource,
  shortcuts: shortcutsSource,
  sheet: sheetSource,
};
