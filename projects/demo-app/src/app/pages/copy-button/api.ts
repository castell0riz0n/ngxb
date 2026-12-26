import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: '[bsCopy]="text"',
    text: 'For a button. As #c="bsCopy", it gives the signal copied() and the method copy(). Where a browser refuses its clipboard, it tries the older way.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['copiedDuration', 'number', '2000', 'How long copied() stays true, in milliseconds.'],
      ['(copySuccess)', 'string', '', 'Gives the text.'],
      ['(copyError)', 'unknown', '', 'Both ways failed. Gives the error of the browser.'],
    ],
  },
  {
    title: 'bs-copy-button',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['text', 'string', 'required', ''],
      ['size', "'xs' | 'sm' | 'lg'", '', ''],
      [
        'aria-label',
        'string',
        'from the settings',
        'With several on a page, say what each of them copies.',
      ],
      ['(copySuccess), (copyError)', 'as above', '', ''],
    ],
  },
  {
    title: 'provideBsConfig({ copyButton })',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [['labels', '{ copy, copied }', 'The name of the button, and what is said afterwards.']],
  },
];
