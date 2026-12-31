import type { ApiTable } from '../../shared/api-tables';

const columns = ['Name', 'Type', 'Default', 'Meaning'];

export const API: ApiTable[] = [
  {
    title: 'bs-form-field',
    text: 'Around one control with a form directive: an input, a select, a text area, a check box, a switch or a field of this library. It sets the id, aria-describedby, aria-invalid and the red border. The message shows while the control is wrong, once people have left it or tried to send.',
    columns,
    codeColumns: 3,
    rows: [
      [
        'label',
        'string',
        'required',
        'The label. Behind a check box and a switch, above all others.',
      ],
      ['help', 'string', "''", 'A text below the control that is always there.'],
      [
        'messages',
        'Record<string, BsErrorText>',
        '{}',
        "Texts for this control by the kind of error, such as { required: 'Choose a city.' }.",
      ],
      ['error()', 'string', "''", 'The message that shows now. With #field="bsFormField".'],
      ['focus()', 'void', '', 'Focuses the control.'],
    ],
  },
  {
    title: 'form[bsForm]',
    text: 'When people send the form and something is wrong, all messages show, and focus goes to the summary, or without one to the first wrong field. Your own handler still runs, so check there whether the form is valid.',
    columns,
    codeColumns: 3,
    rows: [
      [
        'bsForm',
        "FieldTree<unknown> | ''",
        "''",
        'For Signal Forms: the form, or the part of it that is on the page, such as one step. Reactive and template-driven forms are found by themselves.',
      ],
      [
        'showErrors()',
        'boolean',
        '',
        'Does the same from code. Returns whether anything is wrong. With #form="bsForm".',
      ],
    ],
  },
  {
    title: 'bs-error-summary',
    text: 'Stands in a form[bsForm]. Empty until people try to send. Errors of the form itself, and of controls without a bs-form-field, come last.',
    columns,
    codeColumns: 3,
    rows: [['headingLevel', 'number', '2', 'The level of its heading, such as 3 below an h2.']],
  },
  {
    title: 'provideBsConfig({ form })',
    text: 'Which text shows: that of the field, then the message that the error has itself, then the one of the settings.',
    columns,
    codeColumns: 3,
    rows: [
      [
        'labels.errors',
        'Record<string, BsErrorText>',
        'English',
        'By the kind of error. A text, or a function that gets the limit, written with the digits of the language, and the error. There is one for each error of Angular and of this library, and other for the rest. Write minLength and maxLength for all kinds of forms.',
      ],
      ['labels.summary', '(count: number) => string', 'English', 'The heading of the summary.'],
    ],
  },
];
