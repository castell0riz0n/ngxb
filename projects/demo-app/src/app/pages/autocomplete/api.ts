import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'bs-autocomplete',
    text: 'It is <bs-combobox> with other defaults, so all of its inputs, templates and labels work here too. They are on the page Combobox.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['value', 'string', "''", 'Two-way. What is in the field.'],
      ['options', 'T[]', '[]', 'What to propose.'],
      [
        'optionLabel',
        '(option: T) => string',
        'String',
        'The text of an option, which also becomes the value.',
      ],
      ['search, allowCustom', 'boolean', 'true', 'What makes it an autocomplete.'],
    ],
  },
];
