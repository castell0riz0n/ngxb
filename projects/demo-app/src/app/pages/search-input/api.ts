import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'Inputs and outputs',
    text: 'For <bs-search-input> and your own input[bsSearchInput].',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      [
        'searchChange',
        'output of string',
        'none',
        'The text after a pause, or at once on Enter and when it is emptied. Never the same twice in a row. A pause also counts while a keyboard still composes a word.',
      ],
      ['debounce', 'number', '300', 'How long to wait for the next key, in milliseconds.'],
      ['shortcut', 'string', 'none', "Such as 'Control+K', which is ⌘K on a Mac, or '/'."],
    ],
  },
  {
    title: 'Only <bs-search-input>',
    text: 'It works in all kinds of Angular forms.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['value', 'string', "''", 'Two-way. The text at every key.'],
      ['loading', 'boolean', 'false', 'Shows a spinner in place of the icon.'],
      [
        'inputId, size, placeholder, disabled, readonly, showInvalid',
        'as the other fields',
        'none',
        'Passed on to the input, as aria-label, aria-labelledby and aria-describedby are.',
      ],
    ],
  },
  {
    title: 'In a template',
    text: 'With #search="bsSearchInput" on your own input.',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['shortcutLabel()', 'For a <kbd> beside it: Ctrl+K, or ⌘K on a Mac.'],
      ['clear()', 'Empties the field and goes to it.'],
      ['isEmpty()', 'Signal.'],
    ],
  },
  {
    title: 'App-wide settings',
    text: 'provideBsConfig({ searchInput: { … } }).',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['debounce', 'As the input above.'],
      ['labels', 'clear and loading, for screen readers.'],
    ],
  },
];
