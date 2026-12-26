import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'Directives',
    text: 'Colours come from Bootstrap: theme-info, theme-success, theme-warning, theme-danger and the others.',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['[bsAlert]', 'The alert. It gets role="alert", unless you give it another role.'],
      ['appearance', 'default, elevated, minimal or unstyled. Also in provideBsConfig({ alert }).'],
      ['[bsAlertDismiss]', 'Dismisses the alert around it with a click.'],
      ['dismiss()', 'With #alert="bsAlert" in the template. Fades it out.'],
      [
        '(closed)',
        'Fully gone. Remove it from your template here, and move focus if it was inside.',
      ],
    ],
  },
  {
    title: 'Classes',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      [
        'fg-body',
        'Body text colour. Use it with the info, success, warning and primary themes, whose own text is too faint in light mode.',
      ],
      ['alert-instant', 'Goes without fading.'],
      ['alert-heading, alert-link', 'A title and links in the colour of the alert.'],
    ],
  },
  {
    title: 'CSS variables',
    columns: ['Name', 'For'],
    codeColumns: 1,
    rows: [
      ['--bs-alert-bg, --bs-alert-color, --bs-alert-border-color', 'Colours.'],
      ['--bs-alert-padding-x, --bs-alert-padding-y, --bs-alert-gap', 'Space.'],
      ['--bs-alert-border-width, --bs-alert-border-radius', 'Border.'],
      ['--bs-alert-transition-duration', 'Fading.'],
    ],
  },
];
