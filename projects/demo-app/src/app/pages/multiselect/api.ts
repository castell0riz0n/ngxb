import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'bs-multiselect',
    text: 'It is <bs-combobox> with other defaults, so all of its inputs, templates and labels work here too. They are on the page Combobox.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['value', 'V[]', 'null', 'Two-way.'],
      ['options', 'T[]', '[]', 'What can be chosen.'],
      ['multiple, checkboxes', 'boolean', 'true', 'What makes it a multiselect.'],
      [
        'selectAll',
        'boolean',
        'true',
        'A first row that chooses all that is found. Not with maxItems.',
      ],
      ['search', 'boolean', 'false', 'Shows a search at the top of the menu.'],
      ['maxChips', 'number', 'none', 'How many chips to show.'],
      ['searchIn', "'control' | 'popup'", "'popup'", 'Where the search is.'],
    ],
  },
];
