import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'bs-filter-builder',
    text: 'Give it an aria-label, or put it into a bs-form-field. It works in all kinds of forms. A rule that is not complete is the error bsFilterIncomplete.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['fields', 'readonly BsFilterField[]', 'required', 'What people can filter by.'],
      ['value', 'BsFilterGroup', 'no rules', 'The filter, as plain JSON. Use it with [( )].'],
      [
        'maxDepth',
        'number',
        '3',
        'How many groups may be in each other, with the outer one. 1 has no groups.',
      ],
      ['disabled', 'boolean', 'false', 'Turns it off.'],
      [
        'showInvalid',
        'boolean',
        'false',
        'Draws a red border around the values that are missing. In a bs-form-field it is not needed.',
      ],
    ],
  },
  {
    title: 'BsFilterField',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      ['name', 'string', 'What stands in the rules, such as the name of a property.'],
      ['label', 'string', 'What people read.'],
      [
        'type',
        "'text' | 'number' | 'date' | 'boolean' | 'select' | 'multiselect'",
        'Chooses the editor and the ways to compare. A select has one of the options, a multiselect a list of them.',
      ],
      ['options', '{ value, label }[]', 'For select and multiselect.'],
      [
        'operators',
        'BsFilterOperator[]',
        'Only these ways to compare. The first one is for a new rule.',
      ],
    ],
  },
  {
    title: 'BsFilterOperator',
    columns: ['Types', 'Ways to compare'],
    codeColumns: 2,
    rows: [
      ['text', 'contains, notContains, startsWith, endsWith, eq, ne, empty, notEmpty'],
      ['number, date', 'eq, ne, lt, lte, gt, gte, between, empty, notEmpty'],
      ['boolean', 'eq, empty, notEmpty'],
      ['select', 'eq, ne, in, notIn, empty, notEmpty'],
      ['multiselect', 'in, notIn, empty, notEmpty'],
    ],
  },
  {
    title: 'Functions',
    text: 'Both only read the filter, so they also run on a server in Node.js.',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      [
        'bsFilterPredicate(group, fields, { read, toDay }?)',
        'Makes a function that tells whether a row fits. Rules without a value or whose field is not there do not count. ne, notIn and notContains also fit rows without a value, and so does no for yes or no. A value that cannot be read as a number or a day, and a way to compare that the type does not have, do not count either. Case and accents make no difference. toDay is for dates that are neither Date nor text such as 2026-12-31. It is needed where a date adapter other than the default one writes numbers or parts into the rules.',
      ],
      ['bsFilterIsComplete(group)', 'Whether every rule has its value.'],
    ],
  },
  {
    title: 'ng-template[bsFilterValue]',
    text: 'The editor for the value of the field that it names.',
    columns: ['Name', 'Type', 'Meaning'],
    codeColumns: 2,
    rows: [
      ['$implicit', 'BsFilterRule', 'The rule.'],
      ['field', 'BsFilterField', 'Its field.'],
      ['set', '(value) => void', 'Writes the value.'],
      ['disabled', 'boolean', 'Whether the builder is off. set does nothing then.'],
      ['invalid', 'boolean', 'Whether to show that the value is missing.'],
    ],
  },
];
