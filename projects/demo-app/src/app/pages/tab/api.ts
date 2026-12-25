import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'Directives',
    text: 'The left and right arrows, Home and End move between the tabs. Give the list an aria-label.',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      [
        '[bsTabList]',
        'On .nav. With aria-orientation="vertical", the up and down arrows move instead.',
      ],
      ['[bsTab]="name"', 'On a button or a link in the list. May be disabled.'],
      [
        '[bsTabPanel]="name" [tabList]="tabs"',
        'What the tab shows, inside .tab-content. Give it tabindex="0" when nothing in it takes focus.',
      ],
      [
        '*bsTabContent',
        'On contents inside a panel. They are made when the panel first shows, and then stay.',
      ],
      ['hash', 'On a panel: it shows when the part of the address after # is its id.'],
      ['id', 'Of a tab and of a panel, which point at each other. Made up, unless you give one.'],
    ],
  },
  {
    title: 'Of the list',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      ['active', 'string', 'The name of the tab that shows. Use it with [( )].'],
      [
        'activation',
        "'automatic' | 'manual'",
        "With 'manual', the arrow keys only move, and Enter or Space shows the tab. For contents that take time to load.",
      ],
      [
        'current()',
        'Signal<string>',
        'The same, or the first tab when active names none. With #tabs="bsTabList".',
      ],
    ],
  },
  {
    title: 'Classes',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['nav-tabs, nav-pills, nav-underline', 'How the tabs look.'],
      ['tab-pane-instant', 'On a panel, to show it without fading in.'],
    ],
  },
  {
    title: 'CSS variables of .nav',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['--bs-nav-gap, --bs-nav-link-padding-x, --bs-nav-link-padding-y', 'Space.'],
      [
        '--bs-nav-tabs-border-color, --bs-nav-tabs-border-radius, --bs-nav-tabs-link-active-bg, --bs-nav-tabs-link-active-color',
        'With nav-tabs.',
      ],
      [
        '--bs-nav-pills-bg, --bs-nav-pills-link-active-bg, --bs-nav-pills-link-active-color',
        'With nav-pills.',
      ],
      [
        '--bs-nav-underline-border-width, --bs-nav-underline-link-active-color',
        'With nav-underline.',
      ],
    ],
  },
];
