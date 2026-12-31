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
        'Once for each move, when the item is dropped at another place of the same list. It has item, from, to and revert().',
      ],
      ['group', 'string', '', 'Lists with the same name give items to each other.'],
      ['listId', 'unknown', '', 'What canReceive and (transferred) call this list.'],
      ['listLabel', 'string', "''", 'The name of this list for screen readers. Needed with group.'],
      [
        'canReceive',
        '(item: T, fromListId: unknown) => boolean',
        '() => true',
        'Whether an item of another list may come here. The list that it is from always takes it back.',
      ],
      [
        '(transferred)',
        'BsSortableTransfer<T>',
        '',
        'Of the list that an item has come to, once. It has item, from, to, fromList, toList and revert(). Both arrays are already new.',
      ],
    ],
  },
  {
    title: '[bsSortableItem] and button[bsSortableHandle]',
    text: 'Each item has one handle in it. A finger on the rest of the item scrolls. An item can have a list of its own in it, with another group.',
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
      [
        'The other arrow keys',
        'With a group: move it to the list before or after, which skips lists that refuse it.',
      ],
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
      ['--ngxb-sortable-gap-bg', 'as a quiet area', 'The place where it goes, with a group.'],
      ['--ngxb-sortable-gap-color', 'as other borders', 'The line around that place.'],
      ['--ngxb-sortable-over-color', 'primary', 'The line around the list that it goes to.'],
    ],
  },
  {
    title: 'Settings',
    text: 'provideBsConfig({ sortable: { … } }).',
    columns: ['Name', 'Default', 'Meaning'],
    codeColumns: 2,
    rows: [
      ['labels.handle', "(name) => 'Move Chess'", 'The name of a handle.'],
      [
        'labels.instructions, instructionsLinked',
        "'Press Space to pick it up, …'",
        'Read after the name. The second for lists with a group.',
      ],
      [
        'labels.movedTo',
        "(name, list, place, total) => 'Chess, now in Done, place 2 of 4.'",
        'Read out when an item comes to another list.',
      ],
      [
        'labels.grabbed, moved, dropped, cancelled',
        "(name, place, total) => 'Chess, place 2 of 4.'",
        'Read out as it goes on. Places count from 1.',
      ],
    ],
  },
];
