import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'Inputs',
    text: 'For <bs-number-input> and for your own input[bsNumberInput]. Both work in all kinds of Angular forms.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['value', 'number | null', 'null', 'Two-way. null for an empty field.'],
      [
        'min, max',
        'number',
        'none',
        'Steps stop there. A typed number past them stays, with the error min or max.',
      ],
      ['step', 'number', '1', 'For the arrow keys and the buttons.'],
      ['decimals', 'number', '3', 'The most digits after the point.'],
      ['fixedDecimals', 'boolean', 'false', 'Fills them with zeros once someone leaves the field.'],
      ['allowNegative', 'boolean', 'true', 'Whether a minus can be typed.'],
      ['locale', 'string', 'LOCALE_ID', "Such as 'fa-IR'."],
      ['numerals', "'latn' | 'arab' | 'arabext'", 'of the language', 'Which digits to write.'],
      ['disabled', 'boolean', 'false', 'Turns the field off.'],
      ['readonly', 'boolean', 'false', 'It can be read and copied, but not changed.'],
    ],
  },
  {
    title: 'Only <bs-number-input>',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['showSteppers', 'boolean', 'false', 'Buttons for more and less.'],
      ['clearable', 'boolean', 'false', 'A button that empties the field.'],
      ['allowDecimal', 'boolean', 'true', 'false takes whole numbers only.'],
      ['inputId', 'string', 'made up', 'For the for of a label.'],
      ['size', "'sm' | 'lg'", 'none', 'As the other fields of Bootstrap.'],
      ['showInvalid', 'boolean', 'false', 'Draws the red border.'],
      [
        'placeholder, aria-label, aria-labelledby, aria-describedby',
        'as on an input',
        'none',
        'Passed on to the input.',
      ],
      [
        '[bsFieldStart], [bsFieldEnd]',
        'content',
        'none',
        'Elements with these attributes stand inside, before and after the number.',
      ],
    ],
  },
  {
    title: 'button[bsNumberStep]',
    text: 'A step button of your own. It goes on while it is held.',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      ['bsNumberStep', 'number', 'How many steps, such as 1 or -1.'],
      ['for', 'BsNumberInput', 'The field, by its template variable: #number="bsNumberInput".'],
    ],
  },
  {
    title: 'App-wide settings',
    text: 'provideBsConfig({ numberInput: { … } }).',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['locale, numerals', 'As the inputs above.'],
      ['labels', 'increase, decrease and clear, for screen readers.'],
    ],
  },
];
