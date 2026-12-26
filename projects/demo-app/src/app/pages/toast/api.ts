import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'BsToastService',
    text: 'While a modal dialog is open, its toasts move into that dialog. Outside it, nobody could press or hear them.',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      [
        'show(content, options?)',
        'Shows a text, a template or a component. Returns a BsToastRef. Where maxVisible are already open, it waits.',
      ],
      ['toasts()', 'The open ones, in the order they were shown. A signal.'],
      ['clear()', 'Hides all of them, also those that wait.'],
    ],
  },
  {
    title: 'Options of show',
    text: 'As well as variant, progress, autohide, delay, animation and politeness, which are the same as the inputs. A template or a component draws its own icon and buttons.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['placement', 'BsToastPlacement', '', 'Another place than the one in the settings.'],
      ['solid', 'boolean', 'false', 'Fills it with the colour of the variant.'],
      ['icon', 'boolean | TemplateRef', 'true', 'A template, or false for none. Neutral has none.'],
      [
        'action',
        '{ label, run(ref), keepOpen? }',
        '',
        'A button beside the text. It closes the toast, unless keepOpen is true.',
      ],
      ['header', 'string', '', 'A title above the contents, with a button to close it.'],
      ['toastClass', 'string', "''", 'More classes for the toast.'],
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
      ['isOpen()', 'Whether it shows. Not while it waits. A signal.'],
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
        'variant',
        "'success' | 'danger' | 'warning' | 'info' | 'neutral'",
        "'neutral'",
        'Its colour. Danger is also announced at once.',
      ],
      ['progress', 'boolean', 'false', 'Whether a bar shows how much of its time is left.'],
      ['swipe', 'boolean', 'true', 'Whether it can be pushed out to the side.'],
      [
        'autohide',
        'boolean',
        'true',
        'Whether it goes by itself. Its time stands still while the mouse or focus is on it, or the tab is hidden.',
      ],
      ['delay', 'number', '5000', 'After how many milliseconds it goes.'],
      [
        'animation',
        'boolean',
        'true',
        'Whether it slides. It only fades for those who ask for less motion.',
      ],
      [
        'politeness',
        "'polite' | 'assertive'",
        '',
        'Danger is assertive, the others polite. Assertive interrupts a screen reader.',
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
      ['autohide, delay, animation, progress, swipe', '', '', 'As above, for the whole app.'],
      [
        'placement',
        'BsToastPlacement',
        "'bottom-end'",
        "The corner for the service: 'top' or 'bottom', then -start, -center or -end.",
      ],
      ['maxVisible', 'number', '5', 'How many show at once in one place. The others wait.'],
      ['stack', 'boolean', 'false', 'Whether they lie in a pile until someone comes to it.'],
      ['blur', 'boolean', 'false', 'Whether the page shines through.'],
      ['toastClass', 'string', "''", 'More classes for its toasts.'],
      ['closeLabel', 'string', "'Close'", 'The name of its close button for screen readers.'],
    ],
  },
  {
    title: 'CSS variables',
    columns: ['Name', 'For'],
    codeColumns: 1,
    rows: [
      ['--bs-toast-max-width, --bs-toast-font-size', 'Size.'],
      ['--bs-toast-padding-x, --bs-toast-padding-y', 'Space.'],
      ['--bs-toast-spacing', 'Between toasts. Set it on .toast-container.'],
      ['--bs-toast-bg, --bs-toast-color, --bs-toast-border-color', 'Colours.'],
      ['--bs-toast-header-bg, --bs-toast-header-color', 'Title.'],
      ['--bs-toast-transition-duration, --bs-toast-transition-timing', 'Sliding.'],
    ],
  },
];
