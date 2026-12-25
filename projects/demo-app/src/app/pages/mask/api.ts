import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'input[bsMask]',
    text: 'Works in all kinds of Angular forms.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      [
        'bsMask',
        'string',
        'required',
        '0 is a digit, A a letter, * either. All else stands as it is. A \\ before one of the three makes it an ordinary sign.',
      ],
      ['value', 'string', "''", 'Two-way. What was typed, without the signs of the pattern.'],
    ],
  },
  {
    title: 'In a template',
    text: 'With #mask="bsMask".',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['text()', 'The value in its pattern.'],
      ['isComplete()', 'Whether the pattern is full.'],
      [
        'bsMask',
        'The error of a form control whose text is not complete. An empty one is for required.',
      ],
    ],
  },
];
