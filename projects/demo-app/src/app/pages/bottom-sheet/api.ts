import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'Inputs',
    text: 'The same for <bs-bottom-sheet> and for your own dialog[bsBottomSheet]. All but open are also options of the service.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['open', 'boolean', 'false', 'Two-way. Shows and hides the sheet.'],
      [
        'snap',
        "'auto' | 'half' | 'full'",
        "'auto'",
        'How high it is. auto stops at 90% of the window.',
      ],
      [
        'handle',
        'boolean',
        'true',
        'Shows the bar by which it is dragged. Without it, there is no swipe.',
      ],
      [
        'backdrop',
        "boolean | 'static'",
        'true',
        'static does not close on a press outside or a swipe.',
      ],
      ['keyboard', 'boolean', 'true', 'Whether Escape closes it.'],
      ['animation', 'boolean', 'true', 'Slides in and out.'],
      [
        'beforeDismiss',
        '(reason) => boolean | Promise<boolean>',
        'none',
        'Asked before a dismissal. false keeps it open. Closing with a value never asks.',
      ],
      [
        'aria-label, aria-labelledby, aria-describedby',
        'string',
        'none',
        'The name and description for screen readers. Every sheet needs a name.',
      ],
    ],
  },
  {
    title: 'Outputs',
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
    title: 'Inside a sheet',
    text: 'The same in a template and in a component that the service opened. The layout comes from the drawer: drawer-header, drawer-title, drawer-body and drawer-footer.',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['[bsBottomSheetClose]="value"', 'A button that closes the sheet with a value.'],
      [
        '[bsBottomSheetDismiss]="reason"',
        'A button that dismisses it. The reason may be left out.',
      ],
      ['inject(BsActiveBottomSheet)', 'The sheet itself, with close(value) and dismiss(reason).'],
    ],
  },
  {
    title: 'BsBottomSheetService',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      [
        'open(component | template, options)',
        'Opens a sheet and returns a BsBottomSheetRef. A template gets the sheet as its $implicit.',
      ],
      ['openSheets()', 'Signal with every open sheet, oldest first.'],
      ['dismissAll(reason)', 'Dismisses all of them. beforeDismiss may refuse.'],
    ],
  },
  {
    title: 'Options of open()',
    text: 'Besides the inputs above. The name is given with ariaLabel, ariaLabelledBy and ariaDescribedBy.',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      ['inputs', 'object', 'Values for the signal inputs of the component.'],
      ['sheetClass', 'string', 'Classes to add, such as drawer-translucent.'],
      ['injector', 'Injector', 'Where the contents get their services from.'],
    ],
  },
  {
    title: 'BsBottomSheetRef',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      [
        'result',
        'Promise of { closed: true, value } or { closed: false, reason }. Settles once the sheet is gone, and never fails.',
      ],
      ['close(value), dismiss(reason)', 'As inside the sheet.'],
      ['isOpen()', 'Signal.'],
      ['componentInstance, element', 'The component, or null for a template, and the <dialog>.'],
    ],
  },
  {
    title: 'App-wide settings',
    text: 'provideBsConfig({ bottomSheet: { … } }).',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['snap, handle, backdrop, keyboard, animation', 'As the inputs above.'],
      ['sheetClass', 'For the sheets of the service.'],
    ],
  },
  {
    title: 'CSS variables',
    text: 'From Bootstrap. The others of the drawer work too.',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['--bs-drawer-sheet-width', 'How wide it gets in a large window.'],
      ['--bs-drawer-bg, --bs-drawer-color', 'Background and text.'],
      ['--bs-drawer-transition-duration', 'Opening and closing.'],
    ],
  },
];
