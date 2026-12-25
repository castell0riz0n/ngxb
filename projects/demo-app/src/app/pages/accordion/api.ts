import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'details[bsAccordionItem]',
    text: 'You only need it to read or set what is open. Without it, use the class accordion-item. The keyboard and screen readers work through the browser.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['open', 'boolean', 'false', 'Whether it is open. Use it with [( )].'],
      [
        'name',
        'string',
        '',
        'From HTML. Of the items with the same name, the browser keeps one open at a time.',
      ],
    ],
  },
  {
    title: 'Classes',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['accordion', 'Around all items.'],
      ['accordion-header', 'For the summary.'],
      ['accordion-icon', 'An arrow in the header, which turns.'],
      ['accordion-body', 'For the contents.'],
      ['accordion-sm, accordion-gap, accordion-flush', 'Small, with space between, without sides.'],
    ],
  },
  {
    title: 'CSS variables',
    columns: ['Name', 'For'],
    codeColumns: 1,
    rows: [
      ['--bs-accordion-padding-x, --bs-accordion-padding-y, --bs-accordion-gap', 'Space.'],
      ['--bs-accordion-active-bg, --bs-accordion-active-color', 'An open header.'],
      ['--bs-accordion-border-color, --bs-accordion-border-radius', 'Border.'],
      ['--bs-accordion-panel-transition-duration', 'Sliding.'],
    ],
  },
];
