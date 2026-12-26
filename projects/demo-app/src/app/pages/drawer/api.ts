import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'Inputs',
    text: 'For dialog[bsDrawer]. All but open and responsive are also options of the service.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['open', 'boolean', 'false', 'Two-way. Shows and hides the drawer.'],
      ['placement', "'start' | 'end' | 'top' | 'bottom'", "'start'", 'Where it comes from.'],
      [
        'responsive',
        "'sm' | 'md' | 'lg' | 'xl' | '2xl'",
        'none',
        'Only a drawer below this width. Above it, the contents are a part of the page.',
      ],
      ['backdrop', "boolean | 'static'", 'true', 'static does not close on a press outside.'],
      ['keyboard', 'boolean', 'true', 'Whether Escape closes it.'],
      [
        'scroll',
        'boolean',
        'false',
        'The page behind it scrolls. Without a backdrop, it can also be used.',
      ],
      ['animation', 'boolean', 'true', 'Slides in and out.'],
      [
        'beforeDismiss',
        '(reason) => boolean | Promise<boolean>',
        'none',
        'Asked before a dismissal. false keeps it open. Closing with a value never asks.',
      ],
    ],
  },
  {
    title: 'Outputs',
    text: 'For dialog[bsDrawer].',
    columns: ['Name', 'Gives', 'When'],
    codeColumns: 2,
    rows: [
      ['closed', 'the value', 'Closed with a value.'],
      [
        'dismissed',
        'the reason',
        "Closed without one: 'escape', 'backdrop', 'swipe' or your own reason.",
      ],
      ['shown', 'nothing', 'Fully visible.'],
      ['hidden', 'nothing', 'Fully gone.'],
    ],
  },
  {
    title: 'Inside a drawer',
    text: 'The same in a template and in a component that the service opened.',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['[bsDrawerClose]="value"', 'A button that closes the drawer with a value.'],
      ['[bsDrawerDismiss]="reason"', 'A button that dismisses it. The reason may be left out.'],
      ['inject(BsActiveDrawer)', 'The drawer itself, with close(value) and dismiss(reason).'],
    ],
  },
  {
    title: 'BsDrawerService',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      [
        'open(component | template, options)',
        'Opens a drawer and returns a BsDrawerRef. A template gets the drawer as its $implicit.',
      ],
      ['openDrawers()', 'Signal with every open drawer, oldest first.'],
      ['dismissAll(reason)', 'Dismisses all of them. beforeDismiss may refuse.'],
    ],
  },
  {
    title: 'Options of open()',
    text: 'Besides the inputs above.',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      ['inputs', 'object', 'Values for the signal inputs of the component.'],
      ['drawerClass', 'string', 'Classes to add, such as drawer-translucent.'],
      [
        'ariaLabel, ariaLabelledBy, ariaDescribedBy',
        'string',
        'The name and description for screen readers. Every drawer needs a name.',
      ],
      ['injector', 'Injector', 'Where the contents get their services from.'],
    ],
  },
  {
    title: 'BsDrawerRef',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      [
        'result',
        'Promise of { closed: true, value } or { closed: false, reason }. Settles once the drawer is gone, and never fails.',
      ],
      ['close(value), dismiss(reason)', 'As inside the drawer.'],
      ['isOpen()', 'Signal.'],
      ['componentInstance', 'The component, or null for a template.'],
      ['element', 'The <dialog>.'],
    ],
  },
  {
    title: 'App-wide settings',
    text: 'provideBsConfig({ drawer: { … } }).',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['placement, scroll, backdrop, keyboard, animation', 'As the inputs above.'],
      ['drawerClass', 'For the drawers of the service.'],
    ],
  },
  {
    title: 'Method and signal',
    text: 'Reach them with #drawer="bsDrawer".',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['close(value), dismiss(reason)', 'As inside the drawer.'],
      ['isInline()', 'Whether the contents are now a part of the page.'],
    ],
  },
  {
    title: 'CSS classes',
    text: 'From Bootstrap. Add them to the <dialog>.',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['drawer-sheet', 'With placement bottom: against the edge, without space around it.'],
      ['drawer-fit-content', 'Only as tall as its contents.'],
      ['drawer-fullscreen', 'Fills the window.'],
      ['drawer-translucent', 'Lets the page shine through.'],
    ],
  },
  {
    title: 'CSS variables',
    text: 'From Bootstrap. Set them on the drawer.',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      [
        '--bs-drawer-width, --bs-drawer-height',
        'Size, of one at a side, and at the top or bottom.',
      ],
      ['--bs-drawer-inset, --bs-drawer-padding-x, -padding-y', 'Space around and inside it.'],
      ['--bs-drawer-bg, --bs-drawer-color', 'Background and text.'],
      ['--bs-drawer-border-color, -border-width, -border-radius', 'Border.'],
      ['--bs-drawer-backdrop-bg, -backdrop-opacity, -backdrop-blur', 'What covers the page.'],
      ['--bs-drawer-transition-duration', 'Opening and closing.'],
    ],
  },
];
