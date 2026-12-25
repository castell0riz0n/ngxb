import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'Inputs',
    text: 'For <bs-money-input> and your own input[bsMoneyInput]. All inputs of the number input work too, but a minus has to be allowed, and the digits after the point are filled with zeros.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      [
        'value',
        'number | null',
        'null',
        'Two-way. With currencies it is { amount, currency }. Without an amount it is empty for Validators.required too; in a signal form, check the amount.',
      ],
      [
        'currency',
        'string',
        "'USD'",
        "Three letters, such as 'EUR'. input[bsMoneyInput] has no default.",
      ],
      ['decimals', 'number', 'of the currency', 'The most digits after the point.'],
    ],
  },
  {
    title: 'Only <bs-money-input>',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['currencies', 'string[]', 'none', 'Lets people choose one of them.'],
      ['currencyDisplay', "'symbol' | 'code'", "'symbol'", '€ or EUR.'],
      ['currencyPlacement', "'start' | 'end'", "'start'", 'On which side of the amount it stands.'],
      [
        '[bsMoneyIcon]',
        'content',
        'none',
        'An element with this attribute stands in place of the symbol.',
      ],
    ],
  },
  {
    title: 'In a template',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      [
        '#money="bsMoneyInput", money.symbol()',
        'The symbol of the currency, for a .form-adorn-text of your own.',
      ],
      ["'EUR' | bsCurrencySymbol", 'The same without a field: €.'],
    ],
  },
  {
    title: 'App-wide settings',
    text: 'provideBsConfig({ moneyInput: { … } }). The language and the digits come from numberInput.',
    columns: ['Name', 'Meaning'],
    codeColumns: 1,
    rows: [
      ['currencies', "Adds or changes some: { BTC: { symbol: '₿', decimals: 8 } }."],
      ['labels.currency', 'The name of the list of currencies, for screen readers.'],
    ],
  },
];
