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
      [
        'searchIn',
        "'control' | 'popup'",
        "'control'",
        'Where to type. With popup the field is a button, and the menu has a search at its top.',
      ],
      ['groupBy', '(option: T) => string', 'none', 'The name of the group an option belongs to.'],
      ['clearable', 'boolean', 'false', 'Shows a button that takes the value away.'],
      [
        'selectAll',
        'boolean',
        'false',
        'With multiple, a first row that chooses all that is found. Not with maxItems.',
      ],
      ['checkboxes', 'boolean', 'false', 'With multiple, a check box for each option.'],
      ['maxChips', 'number', 'none', 'How many chips to show. One more tells how many are left.'],
      ['placeholder', 'string', "''", 'Shown while there is no value.'],
      ['placement', 'BsPlacement', "'bottom-start'", 'Side of the list. It flips if needed.'],
      [
        'sheetOnMobile',
        "boolean | 'auto'",
        "'auto'",
        'The search is then in the sheet. Below the width of mobileSheet.breakpoint it opens as a sheet at the bottom. With auto, only if mobileSheet.enabled is set.',
      ],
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
    title: 'ng-template[bsOptionGroup], ng-template[bsComboboxTrigger], [bsHighlight]',
    columns: ['Name', 'Gets', 'Meaning'],
    codeColumns: 2,
    rows: [
      ['bsOptionGroup', '$implicit: string', 'Draws the name of a group.'],
      [
        'bsComboboxTrigger',
        '$implicit: T[]',
        'Draws the chosen options in the button, in place of the text or the chips. Write [bsComboboxTrigger]="options" to give the variable its type.',
      ],
      [
        '[bsHighlight]',
        'the text, and [query]',
        'Marks what was searched for. For an option template.',
      ],
    ],
  },
  {
    title: 'provideBsConfig({ combobox })',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      ['placement', 'BsPlacement', 'Default side of the list.'],
      [
        'labels',
        'Partial<BsComboboxLabels>',
        'Texts in your language, also for the four other tags.',
      ],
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
