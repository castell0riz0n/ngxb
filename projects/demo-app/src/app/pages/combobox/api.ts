import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'bs-combobox',
    text: 'T is the type of an option and V that of the value. open(), close() and focus() are methods, isOpen() is a signal.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      [
        'value',
        'V | null, or V[] with multiple',
        'null',
        'Two-way. A value that is not in options shows as its own text.',
      ],
      ['options', 'T[]', '[]', 'What can be chosen.'],
      ['optionLabel', '(option: T) => string', 'String', 'The text of an option.'],
      [
        'optionValue',
        '(option: T) => V',
        'the option',
        'What to store. Return the same thing each time, such as an id.',
      ],
      ['optionDisabled', '(option: T) => boolean', 'none', 'Options that cannot be chosen.'],
      ['search', 'boolean', 'false', 'Lets people type to find an option.'],
      ['multiple', 'boolean', 'false', 'Several values, shown as chips.'],
      ['maxItems', 'number', 'none', 'How many values at most.'],
      [
        'allowCustom',
        'boolean',
        'false',
        'Also takes the typed text, on Enter. Only for values that are strings.',
      ],
      [
        'filter',
        '(option: T, query: string) => boolean, or false',
        'by text',
        'Which options match. With false, all of them do.',
      ],
      ['loading', 'boolean', 'false', 'Says that options are on their way.'],
      ['placeholder', 'string', "''", 'Shown while there is no value.'],
      ['placement', 'BsPlacement', "'bottom-start'", 'Side of the list. It flips if needed.'],
      ['size', "'sm' | 'lg'", 'none', 'Does not apply with multiple.'],
      ['disabled', 'boolean', 'false', 'A form sets it itself.'],
      ['showInvalid', 'boolean', 'false', 'Draws the red border.'],
      ['inputId', 'string', 'generated', 'For the for of a label.'],
      [
        'aria-label, aria-labelledby, aria-describedby',
        'string',
        'none',
        'Passed on to the control inside.',
      ],
      ['searchChange', 'string', '', 'What was typed. Wait a moment yourself before a request.'],
    ],
  },
  {
    title: 'ng-template[bsOption]',
    text: 'Goes inside <bs-combobox> and draws each option. Write [bsOption]="options" to give the variable its type.',
    columns: ['Variable', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      ['$implicit', 'T', 'The option.'],
      ['selected', 'boolean', 'It is chosen.'],
      ['active', 'boolean', 'The arrow keys are on it.'],
      ['query', 'string', 'What was typed.'],
    ],
  },
  {
    title: 'provideBsConfig({ combobox })',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      ['placement', 'BsPlacement', 'Default side of the list.'],
      ['labels', 'Partial<BsComboboxLabels>', 'Texts in your language.'],
    ],
  },
  {
    title: 'CSS variables',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      [
        '--bs-combobox-control-padding-x, --bs-combobox-control-padding-y, --bs-combobox-control-gap',
        'Space in the field, on .combobox-control.',
      ],
      ['--bs-combobox-control-chip-height', 'Height of the chips in the field.'],
      ['--bs-menu-max-height', 'Height of the list before it scrolls, on .menu.'],
    ],
  },
];
