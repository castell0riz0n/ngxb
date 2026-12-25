import { ɵMask } from './mask-format';

const format = (pattern: string, signs: string) => new ɵMask(pattern).format(signs);
const read = (pattern: string, text: string) => {
  const mask = new ɵMask(pattern);
  return mask.fit(mask.read(text));
};

describe('ɵMask', () => {
  it.each([
    ['0000 0000', '', ''],
    ['0000 0000', '1234', '1234'],
    ['0000 0000', '12345', '1234 5'],
    ['(000) 000', '1', '(1'],
    ['(000) 000', '1234', '(123) 4'],
    ['+98 000', '9', '+98 9'],
    ['+9\\0 000', '53', '+90 53'],
    ['00 %', '12', '12 %'],
    ['00 %', '1', '1'],
  ])('writes into %s', (pattern, signs, text) => {
    expect(format(pattern, signs)).toBe(text);
  });

  it.each([
    ['0000 0000', '1234-5678', '12345678'],
    ['0000 0000', '۱۲۳۴ ٥٦٧٨', '12345678'],
    ['0000', '12a34 56', '1234'],
    ['AA00 ****', 'gb29 n1Wq', 'gb29n1Wq'],
    ['AA00', '12ab34', 'ab34'],
    ['AAA', 'آبپ1', 'آبپ'],
    // With the country code, in the ways people write it.
    ['+98 000 000 0000', '+98 912 345 6789', '9123456789'],
    ['+98 000 000 0000', '+98912', '912'],
    ['+98 000 000 0000', '989123456789', '9123456789'],
    ['+98 000 000 0000', '9123456789', '9123456789'],
    // Not the country code: too short for that.
    ['+98 000 000 0000', '981', '981'],
    // Fits as it stands, though it begins like the pattern.
    ['48 000 000 000', '48', '48'],
    ['1 000 000 0000', '1234567890', '1234567890'],
    ['1 000 000 0000', '1 234 567 8900', '2345678900'],
    ['\\DAA', 'DE', 'DE'],
    ['DE00', 'DE12', '12'],
  ])('reads for %s from "%s"', (pattern, text, signs) => {
    expect(read(pattern, text)).toBe(signs);
  });

  it('knows where the signs stand', () => {
    const mask = new ɵMask('(000) 000');
    expect([0, 1, 2, 4, 6, 7].map((place) => mask.count('1234', place))).toEqual([
      0, 0, 1, 3, 3, 4,
    ]);
    expect([0, 1, 3, 4].map((count) => mask.place('1234', count))).toEqual([0, 2, 4, 7]);
  });

  it('knows whether only digits go in', () => {
    expect(new ɵMask('+98 000').isNumeric).toBe(true);
    expect(new ɵMask('AA00').isNumeric).toBe(false);
  });
});
