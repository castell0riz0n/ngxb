import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'bs-skeleton',
    text: 'Nobody hears it. Set aria-busy on what it stands in, as long as that is loading.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['shape', "'text' | 'circle' | 'rect' | 'card'", "'text'", ''],
      ['lines', 'number', '1, in a card 3', 'Of a text or a card. The last of several is shorter.'],
      ['width', 'string | number', 'all there is', 'A CSS length, or a number of pixels.'],
      [
        'height',
        'string | number',
        '',
        'Of the box, the picture of a card, or each line of a text. A circle only has a width.',
      ],
      [
        'animation',
        "'glow' | 'wave' | 'none'",
        "'glow'",
        'It stands still for people who asked for less motion.',
      ],
    ],
  },
  {
    title: 'tr[bsSkeletonRow]',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['columns', 'number', '4', 'How many cells it has.'],
      ['animation', "'glow' | 'wave' | 'none'", "'glow'", 'As above.'],
    ],
  },
  {
    title: 'CSS variables',
    text: 'From Bootstrap. Set them on the skeleton or anything around it.',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['--bs-placeholder-opacity-max, --bs-placeholder-opacity-min', 'Between them it glows.'],
      ['--bs-placeholder-wave-opacity-max, -wave-opacity-min', 'The same for the wave.'],
    ],
  },
];
