import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'BsSpinnerService',
    text: 'The name is "global" unless you give another one. That one covers the page, also over dialogs. On a server, nothing happens.',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      [
        'show(name?, options?)',
        'void',
        'Shows it until hide() was called as often. The latest options hold.',
      ],
      ['hide(name?, { force }?)', 'void', 'With force, it goes even if others still need it.'],
      ['isShown(name?)', 'Signal<boolean>', 'Whether it can be seen. Not during its delay.'],
      [
        'withSpinner(work, options?)',
        'Promise<T> or Observable<T>',
        'Shows it until the Promise settles, or while someone listens to the Observable. The options also take a name.',
      ],
    ],
  },
  {
    title: 'BsSpinnerOptions',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      [
        'text',
        'string | (() => string)',
        '',
        'Stands under the spinner. A function is read as a signal. Without a text, screen readers hear the one from the settings.',
      ],
      ['type', "'border' | 'grow' | 'dots' | 'bars'", "'border'", 'How it moves.'],
      ['size', "'sm' | 'md' | 'lg'", "'md'", ''],
      ['variant', 'string', '', 'A color of Bootstrap, such as primary.'],
      ['blur', 'boolean', 'false', 'Blurs what is under it.'],
      ['backdropOpacity', 'number', '0.85', 'From 0 to 1, how much it hides what is under it.'],
      ['delay', 'number', '0', 'Milliseconds before it appears.'],
      ['template', 'TemplateRef', '', 'Takes the place of the spinner, but not of the text.'],
    ],
  },
  {
    title: '[bsSpinner]="name" or [bsSpinner]="isLoading()"',
    text: 'Covers its element, which is aria-busy meanwhile. What is in it cannot be used. If the element scrolls, put it on one around it.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      [
        'spinnerOptions',
        'BsSpinnerOptions',
        '{}',
        'How it looks and what it says. With a name, the options of show() win.',
      ],
    ],
  },
  {
    title: 'provideBsConfig({ spinner })',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      [
        'type, size, variant, blur, backdropOpacity, delay',
        'as above',
        'What holds where the options say nothing.',
      ],
      ['labels', '{ loading }', 'What screen readers hear when there is no text.'],
    ],
  },
];
