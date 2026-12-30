import type { ApiTable } from '../../shared/api-tables';

const functions = (title: string, text: string, rows: string[][]): ApiTable => ({
  title,
  text,
  columns: ['Function', 'Gives', 'Meaning'],
  codeColumns: 2,
  rows,
});

export const API: ApiTable[] = [
  functions(
    'Setup',
    'Both take what provideBsConfig takes, and your own settings count more. Use them once. Below them, provideBsConfig and provideBsScopedConfig change single settings.',
    [
      [
        'providePersian(config?)',
        'EnvironmentProviders',
        'In place of provideBsConfig: from right to left, the locale fa, the Jalali calendar and the texts of all components.',
      ],
      [
        'bsPersianConfig(config?)',
        'BsConfig',
        'The same as settings, for provideBsScopedConfig in a part of an app. { locale: "fa-u-nu-latn" } writes the digits 0 to 9.',
      ],
    ],
  ),
  functions('Texts', 'Store what bsNormalizePersian gives, and search with bsPersianSearchKey.', [
    [
      'bsNormalizePersian(text, { digits? })',
      'string',
      'Persian ی and ک in place of the Arabic ones. digits is latn or arabext; without it they stay.',
    ],
    [
      'bsPersianSearchKey(text)',
      'string',
      'The same for texts that differ only in letters, marks, half-spaces or digits.',
    ],
    [
      'bsFixHalfSpaces(text)',
      'string',
      'Joins می, نمی, ها, تر and ترین to their word. Sometimes wrong, so only offer it.',
    ],
    [
      'bsFixKeyboardLayout(text, to)',
      'string',
      'What it would have been on the other keyboard, the standard one or the old one of Windows. to is fa or en.',
    ],
    ['bsPersianSlug(text)', 'string', 'A part of an address, with Persian letters.'],
    [
      'bsBidiIsolate(text)',
      'string',
      'Keeps its direction in a title, an aria-label or a file. In a page, use <bdi>.',
    ],
  ]),
  functions('Numbers in words', 'Whole numbers, as far as JavaScript can count exactly.', [
    ['bsNumberToPersianWords(value, { ordinal? })', 'string', 'Empty for what is no whole number.'],
    ['bsPersianWordsToNumber(text)', 'number | null', 'Also with digits in it, such as ۲۵ هزار.'],
  ]),
  functions(
    'Checks',
    'For Signal Forms and for a server. They take digits of any script, spaces and dashes.',
    [
      ['bsIsNationalId(text)', 'boolean', 'کد ملی, ten digits.'],
      ['bsIsLegalId(text)', 'boolean', 'شناسه ملی of a company, eleven digits.'],
      ['bsIsBankCard(text)', 'boolean', '16 digits.'],
      ['bsIsSheba(text)', 'boolean', 'IR and 24 digits.'],
      ['bsIsIranMobile(text)', 'boolean', 'With 0, +98, 0098 or nothing before it.'],
      ['bsIsIranLandline(text)', 'boolean', 'With the code of its area.'],
      ['bsIsIranPostalCode(text)', 'boolean', 'Only that there are ten digits.'],
      ['bsToIranMobile(text, form)', 'string | null', 'In one way, to store it: national or e164.'],
      [
        'bsFormatBankNumber(text)',
        'string',
        'A card or a Sheba in groups of four. Put it into <bdi dir="ltr">.',
      ],
    ],
  ),
  {
    title: 'BsPersianValidators',
    text: 'For reactive forms. An empty field is right.',
    columns: ['Name', 'Error'],
    codeColumns: 2,
    rows: [
      ['nationalId', 'bsNationalId'],
      ['legalId', 'bsLegalId'],
      ['bankCard', 'bsBankCard'],
      ['sheba', 'bsSheba'],
      ['mobile', 'bsIranMobile'],
      ['landline', 'bsIranLandline'],
      ['postalCode', 'bsIranPostalCode'],
    ],
  },
  {
    title: 'input[bsPersianText], textarea[bsPersianText]',
    text: 'Changes the letters while people type or paste. Not for texts in Arabic.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [['digits', "'latn' | 'arabext'", '', 'Without it, digits stay as they were typed.']],
  },
  {
    title: 'Pipes',
    columns: ['In a template', 'Gives'],
    codeColumns: 2,
    rows: [
      ['12 | bsPersianWords', 'دوازده'],
      ['3 | bsPersianWords: { ordinal: true }', 'سوم'],
      ['card | bsBankNumber', '6037 7016 8909 5443'],
      ['sheba | bsBankNumber', 'IR82 0540 1026 8002 0817 9090 02'],
    ],
  },
  functions('For tests', 'They pass the checks, and the same seed gives the same one.', [
    ['bsFakeNationalId(seed)', 'string', 'Somebody may have it, so do not show it as a real one.'],
    ['bsFakeBankCard(seed)', 'string', 'Begins with six zeros.'],
    ['bsFakeSheba(seed)', 'string', 'Of the bank 000, which there is not.'],
  ]),
];
