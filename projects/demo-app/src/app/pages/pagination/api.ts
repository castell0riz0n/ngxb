import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'bs-pagination',
    text: 'It turns round from right to left by itself.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['total', 'number', '', 'How many items there are on all pages. It must be set.'],
      ['page', 'number', '1', 'The page, from 1. Use it with [( )].'],
      [
        'pageSize',
        'number',
        '10',
        'How many items a page has. Use it with [( )]. Another size goes to the first page.',
      ],
      [
        'pageSizeOptions',
        'number[]',
        '[]',
        'Sizes to choose from. Without any there is no choice.',
      ],
      ['maxPages', 'number', '7', 'The most numbers and gaps to show, at least 7.'],
      ['summary', 'boolean', 'false', 'Writes which items are shown, and how many there are.'],
      ['goToPage', 'boolean', 'false', 'A field for the number of a page. Enter goes there.'],
      ['disabled', 'boolean', 'false', 'Such as while a page loads.'],
      ['locale', 'string', 'LOCALE_ID', "How numbers are written, such as 'fa-IR'."],
      ['aria-label', 'string', "'Pages'", 'The name of the list of pages for screen readers.'],
      ['pageCount', 'Signal<number>', '', 'How many pages there are. At least 1.'],
    ],
  },
  {
    title: 'Settings, in provideBsConfig({ pagination: … })',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['locale', 'string', 'LOCALE_ID', 'As above, for the whole app.'],
      [
        'labels',
        'Partial<BsPaginationLabels>',
        'English',
        'pages, first, previous, next, last, page(page), summary(from, to, total), empty, pageSize and goToPage.',
      ],
    ],
  },
  {
    title: 'CSS variables',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['--bs-pagination-active-bg, --bs-pagination-active-color', 'The page itself.'],
      ['--bs-pagination-padding-x, --bs-pagination-padding-y', 'Space in a button.'],
      ['--bs-pagination-border-radius', 'The corners at both ends.'],
    ],
  },
];
