// @ts-nocheck: TypeScript does not know the `loader` attribute yet, and would see the example's exports.
import basic from './examples/basic.ts' with { loader: 'text' };
import withButton from './examples/with-button.ts' with { loader: 'text' };
import inline from './examples/inline.ts' with { loader: 'text' };
import sizes from './examples/sizes.ts' with { loader: 'text' };
import limits from './examples/limits.ts' with { loader: 'text' };
import range from './examples/range.ts' with { loader: 'text' };
import presets from './examples/presets.ts' with { loader: 'text' };
import twoMonths from './examples/two-months.ts' with { loader: 'text' };
import multiple from './examples/multiple.ts' with { loader: 'text' };
import dayTemplate from './examples/day-template.ts' with { loader: 'text' };
import footer from './examples/footer.ts' with { loader: 'text' };
import secondCalendar from './examples/second-calendar.ts' with { loader: 'text' };
import fourCalendars from './examples/four-calendars.ts' with { loader: 'text' };
import reactiveForm from './examples/reactive-form.ts' with { loader: 'text' };
import signalForm from './examples/signal-form.ts' with { loader: 'text' };

/** The files of the examples that run on the page, as text. */
export const SOURCES: Record<string, string> = {
  basic: basic,
  'with-button': withButton,
  inline: inline,
  sizes: sizes,
  limits: limits,
  range: range,
  presets: presets,
  'two-months': twoMonths,
  multiple: multiple,
  'day-template': dayTemplate,
  footer: footer,
  'second-calendar': secondCalendar,
  'four-calendars': fourCalendars,
  'reactive-form': reactiveForm,
  'signal-form': signalForm,
};
