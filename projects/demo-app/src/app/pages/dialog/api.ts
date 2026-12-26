import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'Inputs',
    text: 'For dialog[bsDialog]. All but open are also options of the service.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['open', 'boolean', 'false', 'Two-way. Shows and hides the dialog.'],
      ['size', "'sm' | 'lg' | 'xl' | '2xl'", 'none', 'Another width than the normal one.'],
      [
        'fullscreen',
        "boolean | 'sm' | 'md' | 'lg' | 'xl' | '2xl'",
        'false',
        'Fills the window, always or below a width.',
      ],
      [
        'scrollable',
        'boolean',
        'false',
        'The body scrolls. Use it for contents that may be taller than the window.',
      ],
      ['backdrop', "boolean | 'static'", 'true', 'static does not close on a press outside.'],
      ['keyboard', 'boolean', 'true', 'Whether Escape closes it.'],
      [
        'sheetOnMobile',
        "boolean | 'auto'",
        'false',
        'Below the width of mobileSheet.breakpoint a modal dialog is a sheet at the bottom, with a handle to swipe it away. With auto, only if mobileSheet.enabled is set.',
      ],
      ['modal', 'boolean', 'true', 'false leaves the rest of the page usable.'],
      ['animation', 'boolean', 'true', 'Fades in and out.'],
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
    text: 'For dialog[bsDialog].',
    columns: ['Name', 'Gives', 'When'],
    codeColumns: 2,
    rows: [
      ['closed', 'the value', 'Closed with a value.'],
      ['dismissed', 'the reason', "Closed without one: 'escape', 'backdrop' or your own reason."],
      ['shown', 'nothing', 'Fully visible.'],
      ['hidden', 'nothing', 'Fully gone.'],
    ],
  },
  {
    title: 'Inside a dialog',
    text: 'The same in a template and in a component that the service opened.',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['[bsDialogClose]="value"', 'A button that closes the dialog with a value.'],
      ['[bsDialogDismiss]="reason"', 'A button that dismisses it. The reason may be left out.'],
      ['inject(BsActiveDialog)', 'The dialog itself, with close(value) and dismiss(reason).'],
    ],
  },
  {
    title: 'BsDialogService',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      [
        'open(component | template, options)',
        'Opens a dialog and returns a BsDialogRef. A template gets the dialog as its $implicit.',
      ],
      [
        'confirm(options)',
        'Asks a question and returns a Promise<boolean>. Cancel, Escape and a press outside give false.',
      ],
      ['openDialogs()', 'Signal with every open dialog, oldest first.'],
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
      ['dialogClass', 'string', 'Classes to add, such as dialog-slide-down.'],
      [
        'ariaLabel, ariaLabelledBy, ariaDescribedBy',
        'string',
        'The name and description for screen readers. Every dialog needs a name.',
      ],
      ['injector', 'Injector', 'Where the contents get their services from.'],
    ],
  },
  {
    title: 'Options of confirm()',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['title', 'string', 'required', 'The question.'],
      ['message', 'string', '', 'Text, never HTML.'],
      ['confirmText, cancelText', 'string', 'from the settings', 'The buttons.'],
      ['variant', 'string', "'primary'", 'The color of the confirm button.'],
      ['size', "'sm' | 'lg' | 'xl' | '2xl'", 'none', 'As the input above.'],
      [
        'dialogClass, headerClass, bodyClass, footerClass',
        'string',
        'from the settings',
        'Classes for the dialog and its parts.',
      ],
      [
        'focus',
        "'confirm' | 'cancel'",
        "'confirm'",
        "The button that Enter presses. With variant danger, the default is 'cancel'.",
      ],
    ],
  },
  {
    title: 'BsDialogRef',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      [
        'result',
        'Promise of { closed: true, value } or { closed: false, reason }. Settles once the dialog is gone, and never fails.',
      ],
      ['close(value), dismiss(reason)', 'As inside the dialog.'],
      ['isOpen()', 'Signal.'],
      ['componentInstance', 'The component, or null for a template.'],
      ['element', 'The <dialog>.'],
    ],
  },
  {
    title: 'App-wide settings',
    text: 'provideBsConfig({ dialog: { … } }).',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['size, fullscreen, scrollable, backdrop, keyboard, animation', 'As the inputs above.'],
      ['dialogClass', 'For the dialogs of the service.'],
      ['headerClass, bodyClass, footerClass', 'For the parts of confirm().'],
      ['labels: { confirm, cancel }', "The buttons of confirm(). Default 'OK' and 'Cancel'."],
    ],
  },
  {
    title: 'CSS variables',
    text: 'From Bootstrap. Set them on the dialog.',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['--bs-dialog-width, --bs-dialog-margin, --bs-dialog-padding', 'Size.'],
      ['--bs-dialog-bg, --bs-dialog-color', 'Background and text.'],
      ['--bs-dialog-border-color, -border-width, -border-radius', 'Border.'],
      ['--bs-dialog-box-shadow', 'Shadow.'],
      ['--bs-dialog-backdrop-bg, --bs-dialog-backdrop-blur', 'What covers the page.'],
      ['--bs-dialog-transition-duration', 'Opening and closing.'],
    ],
  },
];
