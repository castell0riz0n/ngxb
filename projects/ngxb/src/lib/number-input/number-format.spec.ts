import { ɵNumberFormat, ɵtoNumber } from './number-format';

const en = new ɵNumberFormat('en-US');
const de = new ɵNumberFormat('de-DE');
const fr = new ɵNumberFormat('fr-FR');
const fa = new ɵNumberFormat('fa-IR');
const ar = new ɵNumberFormat('ar-SA');

describe('ɵNumberFormat', () => {
  it.each([
    [en, '1234567.89', '1,234,567.89'],
    [de, '1234567.89', '1.234.567,89'],
    [fa, '1234567.89', '۱٬۲۳۴٬۵۶۷٫۸۹'],
    [ar, '1234567.89', '١٬٢٣٤٬٥٦٧٫٨٩'],
    [new ɵNumberFormat('en-IN'), '1234567', '12,34,567'],
    [new ɵNumberFormat('fa-IR', 'latn'), '1234.5', '1,234.5'],
    [en, '', ''],
    [en, '-', '-'],
    [en, '-1234', '-1,234'],
    // As far as someone has typed it.
    [en, '.', '.'],
    [en, '1234.', '1,234.'],
    [en, '.5', '.5'],
    [en, '1234.500', '1,234.500'],
    [en, '0', '0'],
  ])('%#: formats %s %s', (format, plain, expected) => {
    expect(format.format(plain)).toBe(expected);
    expect(format.parse(expected)).toBe(plain);
  });

  it('reads back a negative number in every language', () => {
    for (const format of [en, de, fr, fa, ar]) {
      expect(format.parse(format.format('-1234.5'))).toBe('-1234.5');
    }
  });

  it.each(['bn-BD', 'mr-IN-u-nu-deva', 'my-MM', 'en-u-nu-fullwide', 'en-u-nu-mathsanb'])(
    'reads back the digits of %s',
    (locale) => {
      const format = new ɵNumberFormat(locale);
      const text = format.format('-9876543210.5');
      expect(format.parse(text)).toBe('-9876543210.5');
      expect(format.count(text, text.length)).toBe(13);
      expect(format.place(text, 13)).toBe(text.length);
      expect(format.place(text, 2)).toBe(format.format('-9').length);
    },
  );

  it('fills with zeros', () => {
    expect(en.format('1234', 2)).toBe('1,234.00');
    expect(fa.format('1.5', 2)).toBe('۱٫۵۰');
    expect(en.format('', 2)).toBe('');
  });

  it.each([
    ['1,250.50', '1250.50'],
    ['۱٬۲۵۰٫۵۰', '1250.50'],
    ['١٬٢٥٠٫٥٠', '1250.50'],
    ['\u200e\u2212۱۲', '-12'],
  ])('reads %s in English and Persian', (text, expected) => {
    expect(en.parse(text)).toBe(expected);
    expect(fa.parse(text)).toBe(expected);
  });

  it.each([
    [de, '1.250,50', '1250.50'],
    [de, '1,250.50', '1250.50'],
    [de, '1.250.000', '1250000'],
    [en, '1.250,50', '1250.50'],
    [en, '1.250.000,5', '1250000.5'],
    [fr, '1 250,50', '1250.50'],
    [fr, '1\u202f250,50', '1250.50'],
    [en, '$1,250.50', '1250.50'],
    [en, '-$5', '-5'],
    [en, 'USD 1,250', '1250'],
    [fa, '۱٬۲۵۰ ریال', '1250'],
    // The dot belongs to the letters.
    [en, 'Rs. 1250', '1250'],
    [en, 'Rs.1,250.50', '1250.50'],
    [de, '1250 kr.', '1250'],
    [ar, '1250 د.إ.\u200f', '1250'],
    [en, 'USD .5', '.5'],
    // No group is like this, so it is the other language's point.
    [en, '12,50', '12.50'],
    [en, '1250,500', '1250.500'],
    [en, '0,125', '0.125'],
    [de, '1234.56', '1234.56'],
    [de, '1.250', '1250'],
    [en, '1,250', '1250'],
    [en, '-1,250', '-1250'],
    [en, '007', '7'],
    [en, '12 apples 3', null],
    [en, '1.2.3', null],
    [en, '(5)', null],
    [en, '5-', null],
    [en, '1e5', null],
    [en, '1234567890123456', null],
    [en, '', ''],
  ])('%#: reads what is pasted, %s %s', (format, text, expected) => {
    expect(format.parse(text, true)).toBe(expected);
  });

  it('takes no letters and no second point from the keyboard', () => {
    expect(en.parse('12a')).toBeNull();
    expect(en.parse('1.2.')).toBeNull();
    // Not the way of another language, but a group sign in the wrong place.
    expect(de.parse('1,25.')).toBe('1.25');
    // The key beside the digits, where the language has no use for it.
    expect(fr.parse('1.5')).toBe('1.5');
  });

  it.each([
    [1.005, 2, '1.01'],
    [-1.005, 2, '-1.01'],
    [2.5, 0, '3'],
    [-0.4, 0, '0'],
    [0.05, 1, '0.1'],
    [9.99, 1, '10'],
    [1e21, 0, '1000000000000000000000'],
    [1e-7, 2, '0'],
    [null, 2, ''],
    [NaN, 2, ''],
  ])('writes %s with %s decimals', (value, decimals, expected) => {
    expect(en.write(value, decimals)).toBe(expected);
  });

  it('finds the same place again after the groups have moved', () => {
    expect(en.count('1,234.5', 3)).toBe(2);
    expect(en.count('-1,234.5', 8)).toBe(7);
    expect(en.place('12,345.6', 3)).toBe(4);
    expect(en.place('12,345.6', 0)).toBe(0);
    expect(en.place('12', 9)).toBe(2);
    expect(fa.place(fa.format('-1234'), 2)).toBe(fa.format('-1').length);
  });
});

it.each([
  ['', null],
  ['-', null],
  ['.', null],
  ['-0', 0],
  ['12.', 12],
  ['.5', 0.5],
  ['-1250.5', -1250.5],
])('ɵtoNumber %s', (plain, expected) => {
  expect(ɵtoNumber(plain)).toBe(expected);
});
