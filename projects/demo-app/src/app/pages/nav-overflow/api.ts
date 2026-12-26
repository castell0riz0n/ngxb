import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: '[bsNavOverflow]',
    text: 'Goes on an element around the .nav, whose items need the class .nav-item. Do not use it for tabs: a tab list may only hold tabs, so let that one scroll or wrap.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['moreText', 'string', "'More'", 'The text of the button.'],
      ['panelClass, itemClass', 'string', '', 'Classes for the menu, and for each link in it.'],
      ['menuPlacement', 'BsPlacement', "'bottom-end'", 'Side of the menu. It flips if needed.'],
    ],
  },
  {
    title: 'provideBsConfig({ navOverflow })',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      ['moreText', 'string', 'The text of every such button, in your language.'],
      ['panelClass, itemClass', 'string', 'As the inputs above.'],
    ],
  },
  {
    title: 'CSS variables of .nav',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['--bs-nav-gap, --bs-nav-link-padding-x, --bs-nav-link-padding-y', 'Space.'],
      ['--bs-nav-link-color, --bs-nav-link-hover-color, --bs-nav-link-active-color', 'Colours.'],
    ],
  },
];
