import { bsNormalizePersian } from './texts';

const ONES =
  'صفر یک دو سه چهار پنج شش هفت هشت نه ده یازده دوازده سیزده چهارده پانزده شانزده هفده هجده نوزده'.split(
    ' ',
  );
const TENS = 'بیست سی چهل پنجاه شصت هفتاد هشتاد نود'.split(' ');
const HUNDREDS = 'صد دویست سیصد چهارصد پانصد ششصد هفتصد هشتصد نهصد'.split(' ');
// Not everybody has the same name for a thousand of the last one, so it is counted on.
const SCALES: [size: number, name: string][] = [
  [1e9, 'میلیارد'],
  [1e6, 'میلیون'],
  [1e3, 'هزار'],
];

function wordsOf(n: number): string[] {
  for (const [size, name] of SCALES) {
    if (n < size) continue;
    const count = Math.floor(n / size);
    const first = size === 1e3 && count === 1 ? name : `${wordsOf(count).join(' و ')} ${name}`;
    return [first, ...wordsOf(n % size)];
  }
  if (n >= 100) return [HUNDREDS[Math.floor(n / 100) - 1], ...wordsOf(n % 100)];
  if (n >= 20) return [TENS[Math.floor(n / 10) - 2], ...wordsOf(n % 10)];
  return n ? [ONES[n]] : [];
}

export interface BsPersianWordsOptions {
  /** `بیست و سوم` in place of `بیست و سه`. */
  ordinal?: boolean;
}

/** A whole number in words, such as for a cheque. Nothing for any other, as it could not be exact. */
export function bsNumberToPersianWords(
  value: number | null | undefined,
  { ordinal = false }: BsPersianWordsOptions = {},
): string {
  if (!Number.isSafeInteger(value)) return '';
  const n = value as number;
  if (ordinal && n === 1) return 'اول';
  const words = (n < 0 ? 'منفی ' : '') + (wordsOf(Math.abs(n)).join(' و ') || ONES[0]);
  if (!ordinal) return words;
  if (words.endsWith('سی')) return `${words}\u200cام`;
  return words.endsWith('سه') ? `${words.slice(0, -1)}وم` : `${words}م`;
}

/** The number, and how large the next one may be at most: after بیست comes less than ten. */
const VALUES = new Map<string, [value: number, unit: number]>([
  ...ONES.map((word, i) => [word, [i, 1]] as [string, [number, number]]),
  ...TENS.map((word, i) => [word, [(i + 2) * 10, 10]] as [string, [number, number]]),
  ...HUNDREDS.map((word, i) => [word, [(i + 1) * 100, 100]] as [string, [number, number]]),
  ['یکصد', [100, 100]],
]);
const SIZES = new Map(SCALES.map(([size, name]) => [name, size]));

/** Reads a whole number in words, also with digits in it, such as `۲۵ هزار`. `null` if it is none. */
export function bsPersianWordsToNumber(text: string): number | null {
  const words = bsNormalizePersian(text, { digits: 'latn' })
    .trim()
    .split(/[\s\u200c]+/);
  const isNegative = words[0] === 'منفی';
  if (isNegative) words.shift();
  const parts: { value: number; unit: number }[] = [];
  for (const word of words) {
    if (word === 'و') continue;
    const size = SIZES.get(word);
    let value: number;
    let unit: number;
    if (size) {
      let count = 0;
      while (parts.length && parts[parts.length - 1].value < size) count += parts.pop()!.value;
      [value, unit] = [(count || 1) * size, size];
    } else {
      const known = VALUES.get(word) ?? (/^\d+$/.test(word) ? [Number(word), 1] : null);
      if (!known) return null;
      [value, unit] = known;
    }
    if (parts.length && value >= parts[parts.length - 1].unit) return null;
    parts.push({ value, unit });
  }
  if (!parts.length) return null;
  const sum = parts.reduce((all, { value }) => all + value, 0);
  if (!Number.isSafeInteger(sum)) return null;
  return isNegative && sum ? -sum : sum;
}
