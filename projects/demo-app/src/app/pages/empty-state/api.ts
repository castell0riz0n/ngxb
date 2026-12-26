import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'bs-empty-state',
    text: 'It has no role: it is a heading and a text. If it appears after a search, put it in an element with aria-live="polite".',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['title', 'string', 'required', 'Why there is nothing.'],
      ['description', 'string', '', 'What to do about it.'],
      ['headingLevel', 'number', '3', 'From 1 to 6, where it stands among the headings.'],
      ['compact', 'boolean', 'false', 'Takes less room.'],
    ],
  },
  {
    title: 'In the tag',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['bsEmptyIcon', 'Stands on top, and screen readers skip it. 1em is its size.'],
      ['bsEmptyActions', 'Stands below, for buttons and links.'],
    ],
  },
];
