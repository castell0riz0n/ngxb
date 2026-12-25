import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: '[bsToolbar]',
    text: 'Built on Angular Aria. Install @angular/aria and @angular/cdk in the version of your Angular. Give the toolbar an aria-label.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['orientation', "'horizontal' | 'vertical'", "'horizontal'", 'Which arrow keys move.'],
      ['wrap', 'boolean', 'true', 'After the last control comes the first one.'],
      ['softDisabled', 'boolean', 'true', 'Whether the arrow keys stop at disabled controls too.'],
      ['disabled', 'boolean', 'false', 'Disables every control in it.'],
    ],
  },
  {
    title: '[bsToolbarGroup]',
    text: 'Controls that belong together. Give it an aria-label.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [['disabled', 'boolean', 'false', 'Disables every control in it.']],
  },
  {
    title: '[bsToolbarWidget]',
    text: 'One control: a button, a toggle, a menu button or a link. Every control in the toolbar needs it, or Tab stops there too.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      [
        'disabled',
        'boolean',
        'false',
        'Looks disabled and does nothing when pressed. Use this one, not the attribute of the button.',
      ],
      ['id', 'string', 'made up', 'The id of the element.'],
    ],
  },
];
