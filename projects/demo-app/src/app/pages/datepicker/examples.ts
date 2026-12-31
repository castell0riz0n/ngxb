import type { Example } from '../../shared/component-page';
import { BasicExample } from './examples/basic';
import { WithButtonExample } from './examples/with-button';
import { InlineExample } from './examples/inline';
import { SizesExample } from './examples/sizes';
import { LimitsExample } from './examples/limits';
import { RangeExample } from './examples/range';
import { PresetsExample } from './examples/presets';
import { TwoMonthsExample } from './examples/two-months';
import { MultipleExample } from './examples/multiple';
import { DayTemplateExample } from './examples/day-template';
import { FooterExample } from './examples/footer';
import { SecondCalendarExample } from './examples/second-calendar';
import { FourCalendarsExample } from './examples/four-calendars';
import { ReactiveFormExample } from './examples/reactive-form';
import { SignalFormExample } from './examples/signal-form';
import { SOURCES } from './sources';

export const EXAMPLES: Example[] = [
  {
    id: 'basic',
    title: 'Basic input',
    text: 'Type a date or pick one. The popup opens when the field gets focus.',
    component: BasicExample,
    source: SOURCES['basic'],
  },
  {
    id: 'with-button',
    title: 'Input with a button',
    text: 'The popup opens from the button only.',
    component: WithButtonExample,
    source: SOURCES['with-button'],
  },
  {
    id: 'inline',
    title: 'Inline',
    text: 'The calendar is always visible.',
    component: InlineExample,
    source: SOURCES['inline'],
  },
  {
    id: 'sizes',
    title: 'Sizes',
    text: 'Use Bootstrap’s own size classes on the input.',
    component: SizesExample,
    source: SOURCES['sizes'],
  },
  {
    id: 'limits',
    title: 'Limits and disabled days',
    text: 'An earliest date, a latest date, and a rule for single days.',
    component: LimitsExample,
    source: SOURCES['limits'],
  },
  {
    id: 'range',
    title: 'Range',
    text: 'Choose a first and a last day, in either order.',
    component: RangeExample,
    source: SOURCES['range'],
  },
  {
    id: 'presets',
    title: 'Ranges with one click',
    text: 'Weeks, months and years are those of the calendar on screen: try another one above. Your own ranges can be fixed or follow today.',
    component: PresetsExample,
    source: SOURCES['presets'],
  },
  {
    id: 'two-months',
    title: 'Two months',
    text: 'Handy for longer ranges. The popup shows one month on phones.',
    component: TwoMonthsExample,
    source: SOURCES['two-months'],
  },
  {
    id: 'multiple',
    title: 'Several dates',
    text: 'Choose any number of days. Choosing a day again removes it.',
    component: MultipleExample,
    source: SOURCES['multiple'],
  },
  {
    id: 'day-template',
    title: 'Your own day content',
    text: 'Holidays and prices, matched by the stored date so they hold in every calendar.',
    component: DayTemplateExample,
    source: SOURCES['day-template'],
  },
  {
    id: 'footer',
    title: 'Buttons below the days',
    text: 'A template for whatever helps to choose. Today and Clear are there for it to call.',
    component: FooterExample,
    source: SOURCES['footer'],
  },
  {
    id: 'second-calendar',
    title: 'A second calendar',
    text: 'Each day also shows its number in another calendar.',
    component: SecondCalendarExample,
    source: SOURCES['second-calendar'],
  },
  {
    id: 'four-calendars',
    title: 'Four calendars, one value',
    text: 'All four show the same date. Choose a day in any of them.',
    component: FourCalendarsExample,
    source: SOURCES['four-calendars'],
  },
  {
    id: 'reactive-form',
    title: 'Reactive form',
    text: 'Every error the datepicker reports, with a message for each.',
    component: ReactiveFormExample,
    source: SOURCES['reactive-form'],
  },
  {
    id: 'signal-form',
    title: 'Signal form',
    text: 'The same input with Signal Forms.',
    component: SignalFormExample,
    source: SOURCES['signal-form'],
  },
];
