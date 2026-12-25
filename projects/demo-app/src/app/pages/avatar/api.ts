import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: '<bs-avatar>',
    text: 'Its contents, such as an icon, stand in place of the letters.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['src', 'string', 'none', 'The picture. The letters show when it cannot be loaded.'],
      ['name', 'string', "''", 'Gives the letters, and the name for screen readers.'],
      ['size', "'xs' | 'sm' | 'lg' | 'xl'", 'none', 'In between without one.'],
      [
        'status',
        "'online' | 'offline' | 'busy' | 'away'",
        'none',
        'A dot in the corner, read out as well.',
      ],
    ],
  },
  {
    title: '<bs-avatar-group>',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      [
        'max',
        'number',
        'all',
        'How many to show. One more tells how many are left. It counts the avatars directly inside.',
      ],
      ['size', "'xs' | 'sm' | 'lg' | 'xl'", 'none', 'For all in it.'],
    ],
  },
  {
    title: 'App-wide settings',
    text: 'provideBsConfig({ avatar: { labels: { … } } }).',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['online, offline, busy, away', 'The names of the statuses.'],
      ['more', '(count) => string, for the one that counts the rest.'],
    ],
  },
  {
    title: 'CSS variables',
    text: 'From Bootstrap.',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['--bs-avatar-size', 'Width and height.'],
      ['--bs-avatar-border-radius', '50% for a circle.'],
      [
        '--bs-avatar-stack-spacing',
        'On a group: how far they lie over each other, as a part of their size.',
      ],
    ],
  },
];
