import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'input[type=range][bsRange]',
    text: 'Goes on an input in an element with the class .form-range, which also takes a theme class. min, max, step and disabled are the ones of the browser. Works with reactive, template-driven and signal forms.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['bubble', 'boolean', 'false', 'Shows the value above the thumb. Leave room for it.'],
      [
        'formatter',
        '(value: number) => string',
        '',
        'Writes the value for the bubble and for screen readers, such as “€120”.',
      ],
    ],
  },
  {
    title: 'CSS variables of .form-range',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['--bs-range-track-height, --bs-range-thumb-width, --bs-range-thumb-height', 'Size.'],
      ['--bs-range-track-bg, --bs-range-track-fill-bg, --bs-range-thumb-bg', 'Colours.'],
      ['--bs-range-track-border-radius, --bs-range-thumb-border-radius', 'Corners.'],
    ],
  },
];
