import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: '[bsStepper]',
    text: 'On an element with the class stepper. The contents of the steps are yours to show.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['active', 'number', '0', 'Two-way. The step someone is at, counted from 0.'],
      ['linear', 'boolean', 'false', 'A step can only be reached when all before it are valid.'],
    ],
  },
  {
    title: 'In a template',
    text: 'With #stepper="bsStepper".',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      [
        'next(), previous(), goTo(index)',
        'Go to a step, past those that are disabled, and tell whether it was possible.',
      ],
      ['canGoTo(index)', 'Whether it would be possible.'],
      ['isFirst(), isLast()', 'Whether there is none before or after.'],
    ],
  },
  {
    title: '[bsStep]',
    text: 'On an element with the class stepper-item.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['valid', 'boolean', 'true', 'Whether it is done. Only matters with linear.'],
      ['disabled', 'boolean', 'false', 'It is passed over.'],
    ],
  },
  {
    title: 'button[bsStepButton]',
    text: 'In a step, to go to it. It has no inputs.',
    columns: ['Attribute', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['aria-current="step"', 'The step someone is at.'],
      ['aria-disabled="true"', 'It cannot be reached yet, but still be found with the keyboard.'],
    ],
  },
  {
    title: 'CSS variables',
    text: 'From Bootstrap.',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['--bs-stepper-size', 'How large the circles are.'],
      ['--bs-stepper-gap', 'The room between the steps.'],
      ['--bs-stepper-active-bg, --bs-stepper-active-color', 'The steps so far.'],
    ],
  },
];
