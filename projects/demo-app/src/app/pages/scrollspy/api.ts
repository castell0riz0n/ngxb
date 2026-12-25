import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: '[bsScrollSpy]',
    text: 'Goes on an element that holds both the links and the sections. It finds out by itself whether the page scrolls or a part of it.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      [
        'topMargin',
        'string',
        "'12%'",
        'How far below the top a section has to come to count, in px or %. Raise it for a header that covers the top.',
      ],
      ['activeChange', 'string | null', '', 'The id of a section that has just come.'],
      ['active()', 'string | null', '', 'The same id, as a signal.'],
      [
        'refresh()',
        'void',
        '',
        'Looks again. Only needed if sections change inside a part that scrolls by itself.',
      ],
    ],
  },
  {
    title: '[bsScrollSpyLink]="id"',
    text: 'On a link inside [bsScrollSpy], which gets the class active and aria-current="location". A click goes to the section and puts the focus there. The address stays as it is. Add an href too, for the keyboard and for opening it in a new tab. For smooth scrolling, use scroll-behavior in CSS.',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [['bsScrollSpyLink', 'string', 'Required. The id of the section.']],
  },
  {
    title: 'CSS variables of .nav',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      [
        '--bs-nav-link-active-bg, --bs-nav-link-active-color',
        'The link to the section being read.',
      ],
      ['--bs-nav-link-color, --bs-nav-link-hover-color', 'The other links.'],
    ],
  },
];
