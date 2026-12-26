import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'bs-rating',
    text: 'Works in every kind of form. Give it a name with aria-label or aria-labelledby.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['value', 'number | null', 'null', 'Two-way, for use without a form.'],
      ['max', 'number', '5', 'How many icons there are.'],
      ['step', '1 | 0.5', '1', '0.5 also gives halves.'],
      ['readonly', 'boolean', 'false', 'Only shows the value. Screen readers hear an image.'],
      ['disabled', 'boolean', 'false', ''],
      [
        'clearable',
        'boolean',
        'true',
        'A press on the current value, Delete or Backspace gives null.',
      ],
    ],
  },
  {
    title: 'Keys',
    columns: ['Key', 'What it does'],
    codeColumns: 1,
    rows: [
      [
        'ArrowRight, ArrowUp',
        'One step more. From right to left, ArrowLeft in place of ArrowRight.',
      ],
      ['ArrowLeft, ArrowDown', 'One step less.'],
      ['Home, End', 'The lowest and the highest.'],
      ['Delete, Backspace', 'Nothing chosen.'],
    ],
  },
  {
    title: 'ng-template[bsRatingIcon]',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      ['$implicit', 'number', 'Which icon it is, from 0.'],
      ['fill', '0 | 0.5 | 1', 'How much of it is filled.'],
    ],
  },
  {
    title: 'provideBsConfig({ rating })',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      [
        'labels',
        '{ value: (value, max) => string }',
        "What screen readers hear. Default '3 of 5'.",
      ],
    ],
  },
];
