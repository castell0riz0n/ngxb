import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: '[bsCollapse]',
    text: 'Chromium slides. Firefox and Safari open and close at once until they can do the same.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['open', 'boolean', 'false', 'Whether it is open. Use it with [( )].'],
      [
        'horizontal',
        'boolean',
        'false',
        'Slides to the side. Give what is inside a width of its own.',
      ],
      ['hash', 'boolean', 'false', 'Opens when the part of the address after # is its id.'],
      ['id', 'string', 'made up', 'The buttons point at it. Give one of your own if you like.'],
    ],
  },
  {
    title: 'Outputs and methods',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['shown', 'Fully open.'],
      ['hidden', 'Fully closed.'],
      ['toggle()', 'With #name="bsCollapse" in the template.'],
    ],
  },
  {
    title: 'Other directives and classes',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      [
        '[bsCollapseToggle]="name"',
        'Opens and closes it with a click, and tells screen readers about it.',
      ],
      ['collapse-instant', 'Opens and closes without sliding.'],
    ],
  },
];
