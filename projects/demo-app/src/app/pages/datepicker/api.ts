import { Component } from '@angular/core';

interface Table {
  title: string;
  text?: string;
  columns: string[];
  /** The first one or two cells of a row are code. */
  codeColumns: number;
  rows: string[][];
}

const TABLES: Table[] = [
  {
    title: 'Inputs of both',
    text: 'For <bs-datepicker> and input[bsDatepicker]. D is the type of one date: an ISO string unless you provide another BsDateAdapter.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      [
        'value',
        'D | null, BsDateRange<D> | null or D[]',
        'null',
        'Two-way. The shape follows mode.',
      ],
      ['mode', "'single' | 'range' | 'multiple'", "'single'", 'How many days can be chosen.'],
      [
        'calendar',
        'BsCalendar, instance or class',
        'BsCalendarGregorian',
        'The calendar on screen. Never changes the value.',
      ],
      ['locale', 'string', 'LOCALE_ID', 'Language of the names, and digits.'],
      ['minDate, maxDate', 'D | null', 'none', 'First and last day that can be chosen.'],
      [
        'markDisabled',
        '(date, { value, calendar }) => boolean',
        'none',
        'Disables single days. Test value to name the same day in every calendar.',
      ],
      ['firstDayOfWeek', '1 to 7, Monday is 1', "the calendar's", 'First column.'],
      ['displayMonths', 'number', '1', 'Months side by side. The popup shows one on phones.'],
      ['outsideDays', "'visible' | 'hidden'", "'visible'", 'Days of the months around.'],
      [
        'secondaryCalendar',
        'BsCalendar, instance or class',
        'none',
        'Adds a small second day number.',
      ],
      ['secondaryLocale', 'string', "'en'", 'Language of the second calendar.'],
      ['dayTemplate', 'TemplateRef<BsDayContext>', 'none', 'Contents of each day.'],
      [
        'dayNote',
        '(date, info) => string | null',
        'none',
        'Text about a day, such as a price. Read out with the date, and given to the template as note.',
      ],
      ['disabled', 'boolean', 'false', 'Turns everything off.'],
    ],
  },
  {
    title: 'Inputs of the popup',
    text: 'For input[bsDatepicker] only.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['toggleElement', 'HTMLElement', 'none', 'A button that opens and closes the popup.'],
      ['showOnFocus', 'boolean', 'true', 'Opens the popup when the input gets focus.'],
      [
        'placement',
        'BsPlacement',
        "'bottom-start'",
        'Preferred side. It flips where there is no room.',
      ],
      ['format', 'string', "'YYYY/MM/DD'", 'Pattern of the text.'],
      ['readonly', 'boolean', 'false', 'No typing and no popup.'],
    ],
  },
  {
    title: 'Methods and signals',
    text: 'Reach them with #picker="bsDatepicker".',
    columns: ['Name', 'Where', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['navigateTo(date)', 'Both', 'Shows the month of a date.'],
      ['clear()', 'Both', 'Empties the value.'],
      [
        'open(), close(), toggle()',
        'Popup',
        'Opening moves focus into the calendar. For a button, use toggleElement instead.',
      ],
      ['isOpen()', 'Popup', 'Signal, true while the popup is open.'],
    ],
  },
  {
    title: 'App-wide settings',
    text: 'provideBsConfig({ datepicker: { … } }) for the app or a route, provideBsScopedConfig for one component. An input wins over them.',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      [
        'calendar, locale, firstDayOfWeek, displayMonths, outsideDays, secondaryCalendar, secondaryLocale, placement, showOnFocus, format',
        'As the inputs above.',
      ],
      ['numerals', "Digits in place of the locale's own: 'latn', 'arab' or 'arabext'."],
      ['labels', 'Texts for screen readers that the browser cannot supply. English by default.'],
    ],
  },
  {
    title: 'Form errors',
    columns: ['Key', 'Contents', 'When'],
    codeColumns: 2,
    rows: [
      ['bsDateInvalid', '{ text }', 'The typed text is not a date.'],
      ['bsDateMin', '{ min, actual }', 'The date is before minDate.'],
      ['bsDateMax', '{ max, actual }', 'The date is after maxDate.'],
      ['bsDateDisabled', 'true', 'markDisabled refuses the date, or an end of the range.'],
    ],
  },
  {
    title: 'CSS variables',
    text: 'From Bootstrap. Set them on the calendar or on anything around it.',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['--bs-datepicker-bg, --bs-datepicker-color', 'Background and text.'],
      ['--bs-datepicker-border-color, -border-width, -border-radius', 'Border.'],
      ['--bs-datepicker-box-shadow', 'Shadow of the popup.'],
      ['--bs-datepicker-padding, --bs-datepicker-min-width', 'Size.'],
      [
        '--bs-datepicker-font-size, --bs-datepicker-header-font-weight',
        'Text size and heading weight.',
      ],
      ['--bs-datepicker-weekday-color', 'Names of the weekdays.'],
      ['--bs-datepicker-day-hover-bg', 'Day under the pointer.'],
      ['--bs-datepicker-day-today-bg, --bs-datepicker-day-today-color', 'Today.'],
      ['--bs-datepicker-day-selected-bg, --bs-datepicker-day-selected-color', 'Selected day.'],
      ['--bs-datepicker-day-disabled-color', 'Days that cannot be chosen.'],
      ['--bs-datepicker-transition-duration', 'Opening and closing.'],
      ['--bs-datepicker-zindex', 'Stacking of the popup.'],
    ],
  },
];

@Component({
  selector: 'app-datepicker-api',
  template: `
    @for (table of tables; track table.title) {
      <h2 class="h4 mt-5">{{ table.title }}</h2>
      @if (table.text) {
        <p>{{ table.text }}</p>
      }
      <div class="scroll" tabindex="0" role="region" [attr.aria-label]="table.title">
        <table class="table">
          <thead>
            <tr>
              @for (column of table.columns; track column) {
                <th scope="col">{{ column }}</th>
              }
            </tr>
          </thead>
          <tbody>
            @for (row of table.rows; track row[0]) {
              <tr>
                @for (cell of row; track $index) {
                  <td>
                    @if ($index < table.codeColumns) {
                      <code dir="ltr">{{ cell }}</code>
                    } @else {
                      {{ cell }}
                    }
                  </td>
                }
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
  styles: `
    .scroll {
      overflow-x: auto;
    }
    td {
      min-inline-size: 9rem;
    }
  `,
})
export class DatepickerApi {
  protected readonly tables = TABLES;
}
