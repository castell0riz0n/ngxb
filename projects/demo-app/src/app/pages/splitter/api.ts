import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: '<bs-splitter>',
    text: 'The element with bsSplitterStart is the first part. Everything else is the second.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['size', 'number', '50', 'Two-way. How much of the room the first part has, in percent.'],
      ['min, max', 'number', '10, 90', 'How far the bar goes, in percent.'],
      ['step', 'number', '5', 'How far an arrow key moves it, in percent.'],
      [
        'orientation',
        "'horizontal' | 'vertical'",
        "'horizontal'",
        "'vertical' puts one part above the other. Give the splitter a height then.",
      ],
      ['aria-label', 'string', 'of the settings', 'The name of the bar for screen readers.'],
    ],
  },
  {
    title: 'CSS variables',
    columns: ['Name', 'Default', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['--ngxb-splitter-size', '0.75rem', 'The room that the bar takes.'],
      ['--ngxb-splitter-color', 'as borders', 'The line in the bar.'],
      ['--ngxb-splitter-active-color', 'primary', 'The same under the mouse.'],
    ],
  },
  {
    title: 'Settings',
    text: 'provideBsConfig({ splitter: { … } }).',
    columns: ['Name', 'Default', 'Meaning'],
    codeColumns: 2,
    rows: [['label', "'Sizes of the two parts'", 'The name of a bar without an aria-label.']],
  },
];
