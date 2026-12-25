import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'input[bsOtpInput]',
    text: 'Goes on an input in an element with the class .otp, and draws the boxes there. Add .otp-connected, .otp-sm or .otp-lg to that element. It stays one field for screen readers, so it needs one label.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['value', 'string', "''", 'Two-way. The characters so far. Or use it with a form.'],
      [
        'length',
        'number',
        'maxlength, or 6',
        'How many characters. The maxlength of the input does the same.',
      ],
      [
        'characters',
        "'numeric' | 'alphanumeric' | 'alpha'",
        "'numeric'",
        'What can be entered. The rest is left out, also when pasting.',
      ],
      [
        'groups',
        'number[]',
        '[]',
        'Puts a mark between groups of these sizes. [3] is every three.',
      ],
      ['mask', 'boolean', 'false', 'Draws dots. The input still holds the code as text.'],
      ['completed', 'string', '', 'The code, when someone has entered the last missing character.'],
    ],
  },
];
