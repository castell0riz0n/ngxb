import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'What each field gives',
    columns: ['Field', 'Type of the value', 'Empty'],
    codeColumns: 3,
    rows: [
      ['[bsDatepicker]', 'string, Date, BsDateStruct or your own', 'null'],
      ['<bs-number-input>', 'number', 'null'],
      [
        '<bs-money-input>',
        'number, or { amount, currency }',
        'null, or { amount: null, currency }',
      ],
      ['<bs-dual-range>', '[number, number]', 'null'],
      ['[bsOtpInput], [bsMask], <bs-search-input>, <bs-autocomplete>', 'string', "''"],
      ['<bs-select>, <bs-combobox>', 'the type of its options', 'null'],
      ['<bs-multiselect>, <bs-tags-input>', 'a list', '[]'],
    ],
  },
];
