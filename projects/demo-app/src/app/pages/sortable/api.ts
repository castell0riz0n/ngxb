import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: '[bsSortable]',
    text: 'On the element around the items, such as an ul. exportAs bsSortable.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      [
        'bsSortable',
        'readonly T[]',
        '',
        'Required and two-way. The items in their order. A move writes a new array. No item may be in it twice.',
      ],
      ['orientation', "'vertical' | 'horizontal'", "'vertical'", 'How the items stand.'],
      [
        'itemLabel',
        '(item: T) => string',
        'String',
        'The name of an item for screen readers. Needed unless the items are texts.',
      ],
      ['disabled', 'boolean', 'false', 'Nothing can be moved.'],
      [
        '(moved)',
        'BsSortableMove<T>',
        '',
        'Once for each move, when the item is dropped at another place. It has item, from, to and revert().',
      ],
    ],
  },
  {
    title: '[bsSortableItem] and button[bsSortableHandle]',
    text: 'Each item has one handle in it. A finger on the rest of the item scrolls. Lists in lists, and moves from one list to another, are not supported.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['bsSortableItem', 'T', '', 'Required. The item of the array that this element shows.'],
      [
        'aria-label',
        'string',
        'of the settings',
        'On the handle. Its name, when Move and the name of the item is not enough.',
      ],
    ],
  },
  {
    title: 'Keyboard',
    columns: ['Keys', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['Space, Enter', 'Pick up the item, or drop it.'],
      ['Arrow keys', 'Move it by one place. Left and right for a horizontal list.'],
      ['Home, End', 'Move it to the beginning or the end.'],
      ['Escape', 'Put it back.'],
    ],
  },
  {
    title: 'CSS variables',
    columns: ['Name', 'Default', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['--ngxb-sortable-active-bg', 'as the page', 'The background of the item that is moved.'],
      ['--ngxb-sortable-active-color', 'primary', 'The line around it.'],
      ['--ngxb-sortable-active-shadow', 'a shadow', 'Its shadow.'],
    ],
  },
  {
    title: 'Settings',
    text: 'provideBsConfig({ sortable: { … } }).',
    columns: ['Name', 'Default', 'Meaning'],
    codeColumns: 2,
    rows: [
      ['labels.handle', "(name) => 'Move Chess'", 'The name of a handle.'],
      ['labels.instructions', "'Press Space to pick it up, …'", 'Read after the name.'],
      [
        'labels.grabbed, moved, dropped, cancelled',
        "(name, place, total) => 'Chess, place 2 of 4.'",
        'Read out as it goes on. Places count from 1.',
      ],
    ],
  },
];
