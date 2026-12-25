import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'bs-tags-input',
    text: 'It is <bs-combobox> with other defaults, so all of its inputs, templates and labels work here too. They are on the page Combobox.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['value', 'string[]', 'null', 'Two-way.'],
      ['options', 'T[]', '[]', 'What to propose, if anything.'],
      ['maxItems', 'number', 'none', 'How many texts at most.'],
      ['multiple, allowCustom', 'boolean', 'true', 'What makes it a field for tags.'],
    ],
  },
];
