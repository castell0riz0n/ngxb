import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'input[bsPasswordInput]',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [['visible', 'boolean', 'false', 'Two-way. Shows the password.']],
  },
  {
    title: 'button[bsPasswordToggle]',
    text: 'You draw what is in it. The name for screen readers comes from the library.',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      [
        'bsPasswordToggle',
        'BsPasswordInput',
        'The field, by its template variable: #field="bsPasswordInput".',
      ],
    ],
  },
  {
    title: '<bs-password-rules>',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      ['password', 'string', 'What to test.'],
      [
        'rules',
        '{ label, test }[]',
        'A text and a function that tells whether the password keeps the rule.',
      ],
      ['isMet()', 'boolean', 'Whether it keeps all of them. Read it with a template variable.'],
    ],
  },
  {
    title: 'App-wide settings',
    text: 'provideBsConfig({ passwordInput: { labels: { … } } }).',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['show, hide', 'The names of the button.'],
      ['met, missing', 'Read out after each rule.'],
    ],
  },
];
