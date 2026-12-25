import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: '[bsStrength]="password"',
    text: 'Goes on .strength with four .strength-segment in it, or on .strength-bar. An empty password has no level.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['minLength', 'number', '8', 'From how many characters on a password counts as long enough.'],
      [
        'scorer',
        '(password: string) => BsStrengthLevel',
        '',
        'Rates a password in another way. Not asked about an empty one.',
      ],
      [
        'level()',
        "'weak' | 'fair' | 'good' | 'strong' | null",
        '',
        'A signal. Bind it to data-bs-strength of a .strength-text for the color.',
      ],
      ['message()', 'string', '', 'The level in words, as a signal.'],
    ],
  },
  {
    title: 'provideBsConfig({ strength })',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      [
        'labels',
        '{ name, weak, fair, good, strong }',
        'The words for the levels, and a name for screen readers.',
      ],
    ],
  },
];
