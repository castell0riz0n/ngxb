import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'Inputs',
    text: 'For [bsContextMenu], on any element. One inside another wins.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      [
        'bsContextMenu',
        'BsContextMenuContent<T> | null',
        '',
        'Items, a function that makes them for the data, or a template with menu-item buttons. With null, the browser shows its own menu.',
      ],
      ['bsContextMenuData', 'T', 'none', 'What the template, the function and the actions get.'],
      [
        'bsContextMenuDataAt',
        '(point: BsContextMenuPoint) => T',
        'none',
        'Works the data out from clientX and clientY, for an area with no element for each part.',
      ],
      [
        'panelClass, itemClass',
        'string',
        '',
        'Classes for the menu and its submenus, and for every item that is not from a template. Also in provideBsConfig({ contextMenu }).',
      ],
      [
        'bsContextMenuLabel',
        'string',
        "'Context menu'",
        'The name for screen readers. The default is in provideBsConfig({ contextMenu: { ariaLabel } }).',
      ],
      [
        'sheetOnMobile',
        "boolean | 'auto'",
        "'auto'",
        'As for a menu: a sheet at the bottom of a small window.',
      ],
    ],
  },
  {
    title: 'Outputs',
    columns: ['Name', 'When'],
    codeColumns: 1,
    rows: [['contextMenuOpen', 'Before it opens, with the data. A good moment to choose the row.']],
  },
  {
    title: 'BsContextMenuItem',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      [
        'type',
        "'item' | 'checkbox' | 'radio' | 'divider' | 'header'",
        "What it is. Default 'item'.",
      ],
      ['label', 'string', 'The text. A divider needs none.'],
      ['icon', 'string', 'Classes of an icon, such as bi bi-trash.'],
      [
        'shortcut',
        'string',
        'Such as Control+D. Only shown and read out: the app listens for the keys.',
      ],
      ['checked', 'boolean', 'Of a checkbox or a radio item. The action changes it.'],
      ['disabled, danger', 'boolean', 'Cannot be chosen; cannot be undone.'],
      ['items', 'BsContextMenuItem<T>[]', 'A submenu, as deep as you like.'],
      ['action', '(data: T) => void', 'What it does. The menu closes.'],
    ],
  },
  {
    title: 'BsContextMenuService',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      [
        'open(event, content, data, options?)',
        'Opens it where the event happened and returns an object with close(). The options are ariaLabel, sheetOnMobile, panelClass and itemClass. Call event.preventDefault() yourself.',
      ],
    ],
  },
  {
    title: 'Keys and fingers',
    columns: ['Key', 'Does'],
    codeColumns: 1,
    rows: [
      ['Shift+F10, the menu key', 'Opens it for the element with focus, which needs a tabindex.'],
      ['ArrowDown, ArrowUp, Home, End', 'Moves between the items.'],
      ['ArrowRight, ArrowLeft', 'Into a submenu and back. The other way round from right to left.'],
      ['Enter, Space', 'Chooses.'],
      ['Escape', 'Closes the submenu, or the menu, and gives focus back.'],
      ['Half a second with a finger', 'Opens it, unless the finger moves.'],
    ],
  },
];
