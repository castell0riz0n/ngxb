import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'button[bsButtonToggle]',
    text: 'Sets .active and aria-pressed. Keep its text the same in both states, or a screen reader says the change twice.',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [['pressed', 'boolean', 'Whether it is pressed. Use it with [( )].']],
  },
  {
    title: 'CSS variables of a button',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      [
        '--bs-btn-active-bg, --bs-btn-active-color, --bs-btn-active-border-color',
        'Colours while pressed.',
      ],
    ],
  },
];
