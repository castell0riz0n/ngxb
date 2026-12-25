import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'input[type=range][bsRange]',
    text: 'Goes on an input in an element with the class .form-range, which also takes a theme class. min, max, step and disabled are the ones of the browser. Works with reactive, template-driven and signal forms. A reset shows the value of such a form, or else the default of the browser.',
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
    title: 'Marks',
    columns: ['Attribute of the input', 'Meaning'],
    codeColumns: 1,
    rows: [
      [
        'list',
        'The id of a <datalist>. Each option with a number is a mark, and its label is the text below. They are hidden from screen readers.',
      ],
    ],
  },
  {
    title: '<bs-dual-range>',
    text: 'Two values on one track. Works in all kinds of Angular forms. Give the group a name with aria-label or aria-labelledby. A reset of the page’s form keeps the values. Two thumbs at one place part with a press on the track or the keys; the mouse only pulls the one on top.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      [
        'value',
        '[number, number] | null',
        'null',
        'Two-way. The lower and the upper value. null is from min to max.',
      ],
      ['min, max, step', 'number', '0, 100, 1', 'As those of the browser.'],
      ['minGap', 'number', '0', 'How far apart the values have to be.'],
      ['bubble, formatter', 'as above', '', 'For both thumbs.'],
      ['list', 'string', '', 'The id of a <datalist>, for marks.'],
      ['disabled', 'boolean', 'false', 'Turns both off.'],
    ],
  },
  {
    title: 'App-wide settings',
    text: 'provideBsConfig({ range: { labels: { … } } }).',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [['from, to', 'The names of the two thumbs, for screen readers.']],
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
