import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'button[bsFab], a[bsFab]',
    text: 'Give it colours of Bootstrap, such as btn-solid theme-primary, and btn-sm or btn-lg for its size. A .badge in it stands at its corner. It can also be a bsButton, to be busy, and have a bsTooltip.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      [
        'position',
        "'bottom-end' | 'bottom-center' | 'bottom-start' | 'top-end' | 'top-center' | 'top-start'",
        "'bottom-end'",
        'Where it floats. In a bs-fab-menu, that of the menu counts.',
      ],
      [
        'scope',
        "'viewport' | 'container'",
        "'viewport'",
        'Over the window, or in the nearest parent that is position-relative.',
      ],
      ['extended', 'boolean', 'false', 'Has a text beside its icon.'],
      ['appearance', 'BsAppearance', "'default'", 'elevated, minimal or unstyled.'],
    ],
  },
  {
    title: 'bs-fab-menu',
    text: 'Holds one bsFab, which opens it, and its actions. The page can open it, too, with [(open)].',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['open', 'boolean', 'false', 'Whether it is open. Use it with [( )].'],
      ['position, scope', 'as above', 'as above', 'Where it floats.'],
      [
        'direction',
        "'auto' | 'up' | 'down' | 'start' | 'end'",
        "'auto'",
        'Where the actions are. auto is down at the top, and up at the bottom. Without room, they go to the other side.',
      ],
      [
        'trigger',
        "'click' | 'hover' | 'focus' | 'both'",
        "'click'",
        'What opens it besides a click, which always does. both is the mouse and the focus.',
      ],
      ['appearance', 'BsAppearance', "'default'", 'Of the actions: elevated, minimal or unstyled.'],
      [
        'panelStyle',
        'Record<string, string | null>',
        '',
        'Styles for the element around the actions.',
      ],
      ['autoClose', 'boolean', 'true', 'Whether choosing an action closes it.'],
      ['backdrop', 'boolean', 'false', 'Whether the page behind it goes dark.'],
      [
        'sheetOnMobile',
        "boolean | 'auto'",
        "'auto'",
        'Whether the actions are a list at the bottom of a small window. auto does what mobileSheet.enabled says.',
      ],
      [
        'backdropClass, panelClass, itemClass',
        'string',
        '',
        'Classes for the backdrop, the element around the actions, and every action.',
      ],
      ['(shown), (hidden)', 'void', '', 'It is fully visible, or fully gone.'],
    ],
  },
  {
    title: 'button[bsFabAction], a[bsFabAction]',
    text: 'What is in it is its icon, and a .badge if need be. It can be a link with routerLink. Listen to (click).',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      [
        'label',
        'string',
        '',
        'Stands beside it, and is its name. Without one, it needs an aria-label.',
      ],
      ['disabled', 'boolean', 'false', 'It can still have the focus, like every item of a menu.'],
    ],
  },
  {
    title: '[bsFabIcon]',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      [
        'bsFabIcon',
        "'open' | 'closed'",
        'When it is there. Without any, the icon turns by 45 degrees.',
      ],
    ],
  },
  {
    title: 'provideBsConfig({ fab })',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      [
        'position, scope, direction, trigger, backdrop, backdropClass, panelClass, itemClass, appearance',
        'For all of them, as above.',
      ],
    ],
  },
  {
    title: 'CSS variables',
    columns: ['Name', 'Default', 'Meaning'],
    codeColumns: 2,
    rows: [
      [
        '--ngxb-fab-size',
        '3.5rem',
        'How large the button is. By itself, btn-sm is 2.75rem, and btn-lg 4.5rem.',
      ],
      ['--ngxb-fab-action-size', '2.75rem', 'How large an action is.'],
      [
        '--ngxb-fab-offset',
        '1.5rem',
        'How far it is from the edge, besides the safe area of a phone. With a unit, also for 0px.',
      ],
      ['--ngxb-fab-gap', '0.75rem', 'Between the actions.'],
      ['--ngxb-fab-radius', '50rem', ''],
      ['--ngxb-fab-shadow', 'var(--bs-box-shadow-lg)', ''],
      ['--ngxb-fab-z', 'var(--bs-z-fixed)', 'Below drawers, dialogs and toasts.'],
      ['--ngxb-fab-turn', '45deg', 'How far the icon turns while it is open.'],
      ['--ngxb-fab-duration', '0.2s', 'How long an action takes to appear.'],
      ['--ngxb-fab-label-bg, --ngxb-fab-label-color', 'as the page', 'Of the labels.'],
      ['--ngxb-fab-backdrop-bg', 'black, 40%', ''],
    ],
  },
];
