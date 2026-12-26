import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'button[bsButton], a[bsButton]',
    text: 'It has no look of its own: give it classes of Bootstrap, such as btn-solid theme-primary. While it is busy or disabled, no click, key, link or form gets through. As #b="bsButton", it gives the signal look().',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['busy', 'boolean', 'false', 'Something is going on that the app started.'],
      [
        'action',
        '() => Promise | Observable | void',
        '',
        'What a click does. The button is busy until it is over.',
      ],
      [
        'state',
        "'idle' | 'busy' | 'success' | 'error'",
        "'idle'",
        'What it shows. Use it with [( )]. An outcome goes back to idle by itself.',
      ],
      [
        'resetAfter',
        'number',
        '2000',
        'How long an outcome stays, in milliseconds. With 0, action shows none.',
      ],
      ['disabled', 'boolean', 'false', ''],
      [
        'disabledReason',
        'string',
        '',
        'Says in a tooltip why it is disabled. It can then still have the focus.',
      ],
      ['focusableWhenDisabled', 'boolean', 'false', 'The same without a reason.'],
      ['busyText', 'string', '', 'Stands beside the sign while it is busy.'],
      ['spinner', "'border' | 'grow' | 'dots' | 'bars'", "'border'", 'The sign while it is busy.'],
      ['signTemplate', 'TemplateRef', '', 'Draws the sign. Gets the state as let-state.'],
      ['iconPosition', "'start' | 'end'", "'start'", 'Where the sign stands beside the busyText.'],
      [
        'preserveSize',
        'boolean',
        'true',
        'Keeps room for the busyText from the beginning, so that nothing moves.',
      ],
      [
        '(actionSuccess)',
        'T',
        '',
        'Gives the value of the promise, or the last one of the observable.',
      ],
      [
        '(actionError)',
        'unknown',
        '',
        'Gives the error. The library does not report it anywhere else.',
      ],
    ],
  },
  {
    title: 'button[bsButtonToggle]',
    text: 'Sets .active and aria-pressed. Keep its text the same in both states, or a screen reader says the change twice. It can stand on the same button as bsButton.',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [['pressed', 'boolean', 'Whether it is pressed. Use it with [( )].']],
  },
  {
    title: 'provideBsConfig({ button })',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      [
        'spinner, iconPosition, preserveSize, resetAfter',
        'as above',
        'as above',
        'For all buttons.',
      ],
      [
        'labels',
        '{ busy, success, error }',
        "'Loading', 'Done', 'Failed'",
        'What screen readers hear.',
      ],
    ],
  },
  {
    title: 'CSS variables of a button',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      [
        '--bs-btn-active-bg, --bs-btn-active-color, --bs-btn-active-border-color',
        'Colours while pressed.',
      ],
      ['--bs-btn-disabled-opacity', 'How faint it is while disabled.'],
    ],
  },
];
