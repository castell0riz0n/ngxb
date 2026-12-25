import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: '[bsMenubar]',
    text: 'Built on Angular Aria. Install @angular/aria and @angular/cdk in the version of your Angular. Give the menubar an aria-label.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['wrap', 'boolean', 'true', 'After the last item comes the first one.'],
      ['disabled', 'boolean', 'false', 'Disables all of it.'],
      [
        'typeaheadDelay',
        'number',
        '500',
        'How many milliseconds after a letter the next one starts a new word.',
      ],
    ],
  },
  {
    title: '[bsMenubarItem]',
    text: 'An item of the bar or of a menu. Its (click) comes for a press of Enter or Space too.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['bsMenubarItem', 'BsMenubarMenu', '', 'The menu that it opens, if any.'],
      ['checked', 'boolean', '', 'Makes it an item to check. Change the value in (click).'],
      ['role', 'string', "'menuitem' or 'menuitemcheckbox'", "'menuitemradio' for one of several."],
      ['disabled', 'boolean', 'false', 'It can be reached, but not pressed.'],
      ['id', 'string', 'made up', 'The id of the element.'],
    ],
  },
  {
    title: '[bsMenubarMenu]',
    text: 'A menu. It stands inside the menubar. For a submenu, put an element with the class submenu around the item and the menu.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['placement', 'BsPlacement', "'bottom-start'", "Where it stands. Submenus have 'end-start'."],
      ['wrap', 'boolean', 'true', 'After the last item comes the first one.'],
      [
        'expansionDelay',
        'number',
        '100',
        'How many milliseconds the mouse waits before it opens a submenu.',
      ],
      ['typeaheadDelay', 'number', '500', 'As for the menubar.'],
      ['id', 'string', 'made up', 'The id of the element.'],
    ],
  },
  {
    title: 'Settings: provideBsConfig({ menubar: … })',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['backLabel', 'string', "'Back'", 'Leads from a submenu to its parent on small windows.'],
    ],
  },
];
