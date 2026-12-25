import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'bs-select',
    text: 'It is <bs-combobox> with other defaults, so all of its inputs, templates and labels work here too. They are on the page Combobox.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['value', 'V | null', 'null', 'Two-way.'],
      ['options', 'T[]', '[]', 'What can be chosen.'],
      ['search', 'boolean', 'false', 'Shows a search at the top of the menu.'],
      ['groupBy', '(option: T) => string', 'none', 'The name of the group an option belongs to.'],
      ['clearable', 'boolean', 'false', 'Shows a button that takes the value away.'],
      ['searchIn', "'control' | 'popup'", "'popup'", 'Where the search is.'],
    ],
  },
];
