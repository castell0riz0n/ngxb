import { ɵnormalize as normalize } from './normalize';

describe('normalize', () => {
  it.each([
    ['ÉCOLE', 'ecole'],
    ['İzmir', 'izmir'],
    ['علي', 'علی'],
    ['كتاب', 'کتاب'],
    ['آب', 'اب'],
    ['مَرد', 'مرد'],
    ['می\u200cروم', 'میروم'],
    ['کـــتاب', 'کتاب'],
    ['۱۴۰۵ ٢٠٢٦', '1405 2026'],
  ])('reads %s as %s', (text, expected) => {
    expect(normalize(text)).toBe(expected);
  });
});
