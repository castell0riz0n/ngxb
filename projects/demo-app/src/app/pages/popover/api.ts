import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'Inputs',
    text: 'For [bsPopover]. Focus stays on the button. The popover comes next with Tab.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['bsPopover', 'string | TemplateRef', '', 'The contents.'],
      [
        'popoverTitle',
        'string | TemplateRef',
        '',
        'The title, which also names it for screen readers. Without a title or contents, nothing shows.',
      ],
      [
        'sheetOnMobile',
        "boolean | 'auto'",
        'false',
        'Below the width of mobileSheet.breakpoint it opens as a sheet at the bottom. Only one that opens with a click and nothing else.',
      ],
      [
        'placement',
        'BsPlacement',
        "'end'",
        "A side: 'top', 'bottom', 'start' or 'end', alone or with -start or -end. Moves to another side when there is no room.",
      ],
      [
        'triggers',
        'BsTriggers',
        "'click'",
        "What opens it: 'hover', 'focus' and 'click', with spaces between them, or 'manual' for only your code. Use 'click' when there are buttons or links in it.",
      ],
      [
        'delay',
        'number | { show, hide }',
        '0',
        'In milliseconds. After the mouse leaves, it always stays for at least 100, so that the mouse can move onto it.',
      ],
      ['autoClose', 'boolean', 'true', 'Whether a press outside closes it. Escape always does.'],
      [
        'popoverClass, headerClass, bodyClass',
        'string',
        "''",
        'More classes for the popover, its title and its text.',
      ],
      ['animation', 'boolean', 'true', 'Whether it fades.'],
      ['disablePopover', 'boolean', 'false', 'Keeps it closed.'],
    ],
  },
  {
    title: 'Outputs',
    columns: ['Name', 'When'],
    codeColumns: 1,
    rows: [
      ['shown', 'Fully visible.'],
      ['hidden', 'Fully gone.'],
    ],
  },
  {
    title: 'Methods and signals',
    text: 'With #tip="bsPopover" in the template.',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['open(), close(), toggle()', 'Without any delay.'],
      ['isOpen()', 'Whether it shows. A signal.'],
    ],
  },
  {
    title: 'App-wide settings',
    text: 'provideBsConfig({ popover: { … } }).',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      [
        'placement, triggers, delay, animation, autoClose, popoverClass, headerClass, bodyClass',
        'As the inputs above.',
      ],
    ],
  },
  {
    title: 'CSS variables',
    text: 'From Bootstrap. Set them on a class given in popoverClass.',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['--bs-popover-max-width, --bs-popover-font-size', 'Size.'],
      ['--bs-popover-bg, --bs-popover-border-color, --bs-popover-border-width', 'Box.'],
      ['--bs-popover-border-radius, --bs-popover-box-shadow', 'Corners and shadow.'],
      [
        '--bs-popover-header-bg, --bs-popover-header-color, --bs-popover-header-font-size',
        'Title.',
      ],
      [
        '--bs-popover-body-color, --bs-popover-body-padding-x, --bs-popover-body-padding-y',
        'Contents.',
      ],
      [
        '--bs-popover-arrow-width, --bs-popover-arrow-height, --bs-popover-arrow-border',
        'The arrow.',
      ],
      ['--bs-popover-transition-duration', 'Fading.'],
    ],
  },
];
