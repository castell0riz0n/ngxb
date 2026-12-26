import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: '<bs-sparkline>',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['values', '(number | null)[]', 'required', 'From the oldest to the newest.'],
      ['type', "'line' | 'bar'", "'line'", 'Bars begin at zero, up and down.'],
      ['min', 'number', 'the least', 'What stands at the bottom. For bars it is at most 0.'],
      ['max', 'number', 'the most', 'What stands at the top.'],
      [
        'aria-label',
        'string',
        'none',
        'What it says in words. Without it, it is hidden from screen readers.',
      ],
    ],
  },
  {
    title: 'CSS variables',
    text: 'It is 6rem wide and one line high. Set inline-size and block-size for another size.',
    columns: ['Name', 'Default', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['--ngxb-sparkline-color', 'of the theme class, or primary', 'The line and the bars.'],
      ['--ngxb-sparkline-width', '2px', 'How thick the line is.'],
    ],
  },
];
