import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'BsToastService',
    text: 'While a modal dialog is open, its toasts move into that dialog. Outside it, nobody could press or hear them.',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['show(content, options?)', 'Shows a text, a template or a component. Returns a BsToastRef.'],
      ['toasts()', 'The open ones, in the order they were shown. A signal.'],
      ['clear()', 'Hides all of them.'],
    ],
  },
  {
    title: 'Options of show',
    text: 'As well as autohide, delay, animation and politeness, which are the same as the inputs.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['header', 'string', '', 'A title above the contents, with a button to close it.'],
      ['toastClass', 'string', "''", 'More classes, such as theme-danger.'],
      ['injector', 'Injector', '', 'Where a component gets its services from.'],
    ],
  },
  {
    title: 'BsToastRef',
    text: 'A template gets it as its context. A component injects BsToast, which also has hide().',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['hide()', 'Hides it.'],
      ['isOpen()', 'Whether it shows. A signal.'],
      ['hidden', 'A promise that settles once it is gone.'],
    ],
  },
  {
    title: 'Inputs',
    text: 'For [bsToast], a toast in your own template. It shows where you put it.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['open', 'boolean', 'false', 'Whether it shows. Use it with [( )].'],
      [
        'autohide',
        'boolean',
        'true',
        'Whether it goes by itself. It waits while the mouse or focus is on it.',
      ],
      ['delay', 'number', '5000', 'After how many milliseconds it goes.'],
      ['animation', 'boolean', 'true', 'Whether it fades.'],
      [
        'politeness',
        "'polite' | 'assertive'",
        "'polite'",
        'Use assertive only for what cannot wait: it interrupts a screen reader.',
      ],
    ],
  },
  {
    title: 'Outputs and other directives',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['shown', 'Fully visible.'],
      ['hidden', 'Fully gone.'],
      ['[bsToastDismiss]', 'Hides the toast around it with a click.'],
    ],
  },
  {
    title: 'Settings',
    text: 'provideBsConfig({ toast: { … } })',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['autohide, delay, animation', '', '', 'As above, for the whole app.'],
      [
        'placement',
        'BsToastPlacement',
        "'bottom-end'",
        "The corner for the service: 'top' or 'bottom', then -start, -center or -end.",
      ],
      ['closeLabel', 'string', "'Close'", 'The name of its close button for screen readers.'],
    ],
  },
  {
    title: 'CSS variables',
    columns: ['Name', 'For'],
    codeColumns: 1,
    rows: [
      ['--bs-toast-max-width, --bs-toast-font-size', 'Size.'],
      ['--bs-toast-padding-x, --bs-toast-padding-y, --bs-toast-spacing', 'Space.'],
      ['--bs-toast-bg, --bs-toast-color, --bs-toast-border-color', 'Colours.'],
      ['--bs-toast-header-bg, --bs-toast-header-color', 'Title.'],
      ['--bs-toast-transition-duration', 'Fading.'],
    ],
  },
];
