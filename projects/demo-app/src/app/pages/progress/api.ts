import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'bs-progress',
    text: 'A bar. Name it with aria-label or aria-labelledby.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['value', 'number | null', 'null', 'How far it is. With null, nobody knows, and it moves.'],
      ['max', 'number', '100', 'The value when all is done.'],
      ['variant', 'string', '', 'A color of Bootstrap, such as success or danger.'],
      ['striped', 'boolean', 'false', 'Draws stripes.'],
      ['animated', 'boolean', 'false', 'Lets the stripes move. Not with reduced motion.'],
      ['label', "'none' | 'inside' | 'end' | 'top'", "'none'", 'Where the number stands.'],
      [
        'formatter',
        '(value: number, max: number) => string',
        '',
        'Writes the number, also for screen readers. By default, a percentage.',
      ],
      ['locale', 'string', 'LOCALE_ID', 'The language that the number is written in.'],
    ],
  },
  {
    title: 'bs-progress-stacked',
    text: 'Holds several bs-progress. Each fills as much of the bar as its value.',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [['label="inside"', 'The only place where each can write its number.']],
  },
  {
    title: 'bs-circular-progress',
    text: 'A ring. It has value and locale as above, and always ends at 100.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['size', 'number', '48', 'In pixels.'],
      ['strokeWidth', 'number', '4', 'How thick the ring is, in pixels.'],
      [
        'status',
        "'active' | 'success' | 'error' | 'muted'",
        "'active'",
        'The color, and the sign in the middle: a check mark or an exclamation mark.',
      ],
      ['showValue', 'boolean', 'true', 'Whether the percentage stands in the middle.'],
    ],
  },
  {
    title: 'provideBsConfig({ progress })',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [['locale', 'string', 'The language of the numbers, for the whole app.']],
  },
  {
    title: 'CSS variables of .progress and .progress-stacked',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['--bs-progress-height, --bs-progress-border-radius', 'Size and corners.'],
      ['--bs-progress-bg, --bs-progress-bar-bg', 'The color of what is left, and of the bar.'],
      ['--bs-progress-bar-transition', 'How the bar grows.'],
    ],
  },
];
