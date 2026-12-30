import { ɵnormalize, ɵtoPlainDigits } from '@whiteink/ngxb';

export interface BsPersianTextOptions {
  /** `latn` for 0 to 9, `arabext` for ۰ to ۹. Without it, digits stay as they are. */
  digits?: 'latn' | 'arabext';
}

const toPersianDigits = (text: string) =>
  text.replace(/\d/g, (digit) => String.fromCharCode(0x6f0 + Number(digit)));

/**
 * A text as it should be stored: with the Persian ی and ک in place of the Arabic ones, and without
 * the line that makes words longer. Half-spaces stay.
 */
export function bsNormalizePersian(text: string, { digits }: BsPersianTextOptions = {}): string {
  const clean = text
    // Letters in the shape that they are drawn in, from old programs and PDF files.
    .replace(/[\uFB50-\uFDC7\uFDF2\uFE80-\uFEFC]/g, (letter) => letter.normalize('NFKC'))
    .normalize('NFC')
    .replace(/[يى]/g, 'ی')
    .replace(/ك/g, 'ک')
    .replace(/\u0640/g, '');
  if (!digits) return clean;
  const plain = ɵtoPlainDigits(clean);
  return digits === 'latn' ? plain : toPersianDigits(plain);
}

/**
 * The same for all texts that people take for the same, whatever letters, marks, half-spaces and
 * digits they are written with. To search and compare, not to show or to store in place of the text.
 */
export function bsPersianSearchKey(text: string): string {
  return ɵnormalize(bsNormalizePersian(text)).replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
}

const ENDINGS = 'ها(?:یی|یم|یت|یش|یمان|یتان|یشان|ی)?|تر(?:ین)?';
const BEGINNING = /(^|[^\p{L}\p{M}\u200c])(ن?می) +(?=\p{L})/gu;
const ENDING = new RegExp(`(\\p{L}) +(${ENDINGS})(?![\\p{L}\\p{M}\\u200c])`, 'gu');

/**
 * Joins می, نمی, ها, تر and ترین to their word with a half-space. It goes by the letters and not by
 * the meaning, so it is sometimes wrong: offer it to people, and do not change what they type.
 */
export function bsFixHalfSpaces(text: string): string {
  return text.replace(BEGINNING, '$1$2\u200c').replace(ENDING, '$1\u200c$2');
}

/** The part of an address that names a page. Persian letters stay, which browsers and search engines can read. */
export function bsPersianSlug(text: string): string {
  return bsNormalizePersian(text, { digits: 'latn' })
    .toLowerCase()
    .replace(/\p{M}/gu, '')
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-|-$/g, '');
}

// What the standard keyboard, ISIRI 9147, and the old one of Windows have in common. They have پ in
// different places, and the old one has ئ where the other has پ.
const KEYS = "qwertyuiop[]asdfghjkl;'zxcvbnm,?HCM";
const LETTERS = 'ضصثقفغعهخحجچشسیبلاتنمکگظطزرذدپو؟آژء';
const TO_PERSIAN = new Map([...KEYS].map((key, i) => [key, LETTERS[i]])).set('\\', 'پ');
const TO_ENGLISH = new Map([...LETTERS].map((letter, i) => [letter, KEYS[i]])).set('ئ', 'm');

/**
 * What a text would have been on the other keyboard, for people who forgot to switch: `sghl` is
 * سلام. Ask them whether that is what they meant.
 */
export function bsFixKeyboardLayout(text: string, to: 'fa' | 'en'): string {
  if (to === 'en')
    return [...ɵtoPlainDigits(text)].map((sign) => TO_ENGLISH.get(sign) ?? sign).join('');
  const letters = [...text].map(
    (sign) => TO_PERSIAN.get(sign) ?? TO_PERSIAN.get(sign.toLowerCase()) ?? sign,
  );
  return toPersianDigits(letters.join(''));
}

/**
 * Keeps a text together inside of one in the other direction, where there can be no `<bdi>`: in a
 * `title`, an `aria-label` or a file. It adds two signs that nobody sees, so do not store it.
 */
export const bsBidiIsolate = (text: string): string => (text ? `\u2068${text}\u2069` : '');
