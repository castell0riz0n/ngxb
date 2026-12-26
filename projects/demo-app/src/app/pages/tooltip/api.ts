import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'Inputs',
    text: 'For [bsTooltip]. Use it on something that takes focus, so that it also works without a mouse.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['bsTooltip', 'string | TemplateRef', '', 'The contents. Without any, nothing shows.'],
      [
        'placement',
        'BsPlacement',
        "'top'",
        "A side: 'top', 'bottom', 'start' or 'end', alone or with -start or -end. Moves to another side when there is no room.",
      ],
      [
        'triggers',
        'BsTriggers',
        "'hover focus'",
        "What opens it: 'hover', 'focus' and 'click', with spaces between them, or 'manual' for only your code.",
      ],
      [
        'delay',
        'number | { show, hide }',
        '0',
        'In milliseconds. After the mouse leaves, it always stays for at least 100, so that the mouse can move onto it.',
      ],
      ['tooltipClass', 'string', "''", 'More classes for the tooltip.'],
      ['animation', 'boolean', 'true', 'Whether it fades.'],
      ['disableTooltip', 'boolean', 'false', 'Keeps it closed.'],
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
    text: 'With #tip="bsTooltip" in the template.',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['open(), close(), toggle()', 'Without any delay.'],
      ['isOpen()', 'Whether it shows. A signal.'],
    ],
  },
  {
    title: 'App-wide settings',
    text: 'provideBsConfig({ tooltip: { … } }).',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [['placement, triggers, delay, animation, tooltipClass', 'As the inputs above.']],
  },
  {
    title: 'CSS variables',
    text: 'From Bootstrap. Set them on a class given in tooltipClass.',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['--bs-tooltip-max-width, --bs-tooltip-padding-x, --bs-tooltip-padding-y', 'Size.'],
      ['--bs-tooltip-bg, --bs-tooltip-color, --bs-tooltip-opacity', 'Colours.'],
      ['--bs-tooltip-font-size, --bs-tooltip-border-radius', 'Text and corners.'],
      ['--bs-tooltip-arrow-width, --bs-tooltip-arrow-height', 'The arrow.'],
      ['--bs-tooltip-transition-duration', 'Fading.'],
    ],
  },
];
