import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'What to use',
    text: 'For what is not here or in the list of components, such as cards, badges, spinners and progress bars, use the markup in Bootstrap’s own documentation.',
    columns: ['In Bootstrap', 'With this library'],
    codeColumns: 0,
    rows: [
      ['Chips', 'Classes. Chips in a field come with the combobox.'],
      ['Stepper', 'Classes, with aria-current="step" on the current step.'],
      ['Toggler', 'A class or attribute binding with a signal.'],
      ['Navbar', 'Classes, with a drawer for small screens. See Drawer.'],
      ['Typeahead', 'The combobox, with its search.'],
    ],
  },
  {
    title: 'CSS variables of .chip',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['--bs-chip-height, --bs-chip-padding-x, --bs-chip-gap', 'Size and space.'],
      ['--bs-chip-bg, --bs-chip-color, --bs-chip-border-color', 'Colours.'],
      ['--bs-chip-selected-bg, --bs-chip-selected-color', 'Colours while active.'],
      ['--bs-chip-border-radius', 'Corners.'],
    ],
  },
  {
    title: 'CSS variables of .stepper',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['--bs-stepper-size, --bs-stepper-font-size, --bs-stepper-track-size', 'Size.'],
      ['--bs-stepper-gap, --bs-stepper-text-gap', 'Space.'],
      ['--bs-stepper-bg', 'Steps to come.'],
      ['--bs-stepper-active-bg, --bs-stepper-active-color', 'Steps up to the current one.'],
    ],
  },
];
