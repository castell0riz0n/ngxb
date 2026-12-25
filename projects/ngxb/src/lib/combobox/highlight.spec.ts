import { split } from './highlight';
import { ɵnormalize as normalize } from '@whiteink/ngxb';

const marked = (text: string, query: string) =>
  split(text, normalize(query))
    .map((part) => (part.isMatch ? `[${part.text}]` : part.text))
    .join('');

describe('split', () => {
  it.each([
    ['Tehran', 'eh', 'T[eh]ran'],
    ['Banana', 'an', 'B[an][an]a'],
    ['Tehran', '', 'Tehran'],
    ['Tehran', 'x', 'Tehran'],
    ['Tehran', 'TEHRAN', '[Tehran]'],
    // One letter that is two after normalizing, accents, an Arabic letter, and digits.
    ['ﬁle', 'fi', '[ﬁ]le'],
    ['Zürich', 'ur', 'Z[ür]ich'],
    ['Zu\u0308rich', 'ur', 'Z[u\u0308r]ich'],
    ['كرج', 'کر', '[كر]ج'],
    ['ردیف ۱۲', '12', 'ردیف [۱۲]'],
    ['می\u200cروم', 'میر', '[می\u200cر]وم'],
  ])('%s for %s', (text, query, expected) => {
    expect(marked(text, query)).toBe(expected);
  });
});
