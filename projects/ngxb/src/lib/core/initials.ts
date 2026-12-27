/** The first letters of the first and the last name. */
export function ɵinitials(name: string): string {
  const words = name.split(/\s+/).filter((word) => /[\p{L}\d]/u.test(word));
  const letters = (words.length > 1 ? [words[0], words.at(-1)!] : words).map(
    // With the marks that belong to a letter.
    (word) => word.match(/[\p{L}\d]\p{M}*/u)![0],
  );
  // Keeps the letters of scripts such as Arabic from joining into a word. These have none that do.
  const isApart = /[\p{Script=Latin}\p{Script=Greek}\p{Script=Cyrillic}]/u.test(letters[0]);
  return letters.join(isApart ? '' : '\u200c');
}
