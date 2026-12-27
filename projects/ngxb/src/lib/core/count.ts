/** As people count: a letter with its marks is one, and a Persian word with a half-space is one. */
export function ɵcountText(text: string, locale: string): { words: number; characters: number } {
  let words = 0;
  for (const { isWordLike } of new Intl.Segmenter(locale, { granularity: 'word' }).segment(text))
    if (isWordLike) words++;
  return { words, characters: ɵcountCharacters(text) };
}

export function ɵcountCharacters(text: string): number {
  // Letters that never join with their neighbours need no help, and this is much faster.
  if (/^[\n -~]*$/.test(text)) return text.length;
  let count = 0;
  for (const _ of new Intl.Segmenter().segment(text)) count++;
  return count;
}
