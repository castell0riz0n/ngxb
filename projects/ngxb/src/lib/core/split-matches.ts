import { ɵnormalize as normalize } from './normalize';

/** Cuts a text where a normalized query was found in it. */
export function ɵsplitMatches(text: string, query: string): { text: string; isMatch: boolean }[] {
  // Normalizing makes some letters longer or shorter, so remember where each one came from.
  let plain = '';
  const origin: number[] = [];
  let at = 0;
  for (const letter of text) {
    const short = normalize(letter);
    plain += short;
    for (let index = 0; index < short.length; index++) origin.push(at);
    at += letter.length;
  }
  const parts: { text: string; isMatch: boolean }[] = [];
  const add = (from: number, to: number, isMatch: boolean) => {
    if (from < to) parts.push({ text: text.slice(from, to), isMatch });
  };
  let done = 0;
  for (let index = query ? plain.indexOf(query) : -1; index >= 0;) {
    const from = origin[index];
    const next = index + query.length;
    const to = origin[next] ?? text.length;
    add(done, from, false);
    add(Math.max(done, from), to, true);
    done = to;
    index = plain.indexOf(query, next);
  }
  add(done, text.length, false);
  return parts;
}
