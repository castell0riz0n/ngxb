import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: '[bsListbox]',
    text: 'Built on Angular Aria. Install @angular/aria and @angular/cdk in the version of your Angular. Give the list an aria-label.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      [
        'value',
        'V | readonly V[] | null',
        'null',
        'The chosen option. With multi, an array. Use it with [( )], or bind the list to a form. A value that has no option yet is kept.',
      ],
      ['multi', 'boolean', 'false', 'Allows several.'],
      ['orientation', "'vertical' | 'horizontal'", "'vertical'", 'Which arrow keys move.'],
      ['wrap', 'boolean', 'true', 'After the last option comes the first one.'],
      [
        'readonly',
        'boolean',
        'false',
        'The options can be read with the keyboard, but not changed.',
      ],
      ['disabled', 'boolean', 'false', 'Disables the whole list. A form can do so too.'],
      ['softDisabled', 'boolean', 'true', 'Whether the arrow keys stop at disabled options too.'],
      [
        'typeaheadDelay',
        'number',
        '500',
        'How many milliseconds after a letter the next one starts a new word.',
      ],
      ['id', 'string', 'made up', 'The id of the element.'],
    ],
  },
  {
    title: '[bsListboxOption]',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['bsListboxOption', 'V', '', 'The value of the option. Objects are compared by identity.'],
      ['disabled', 'boolean', 'false', 'It can be reached, but not chosen.'],
      ['label', 'string', 'its text', 'What typing looks for.'],
      ['id', 'string', 'made up', 'The id of the element.'],
    ],
  },
  {
    title: 'CSS variables',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['--bs-list-group-active-bg, --bs-list-group-active-color', 'Colours of a chosen option.'],
    ],
  },
];
