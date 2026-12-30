import { ɵtoPlainDigits } from '@whiteink/ngxb';
import { cardCheck, nationalIdCheck, shebaRest, sumOf } from './checksums';

/** Without what people put between the digits, and the marks that come along when they copy it. */
const plain = (text: string) =>
  ɵtoPlainDigits(text)
    .replace(/[\s\u200b-\u200f\u202a-\u202e\u2066-\u2069\u061c._‐-―−()/-]/g, '')
    .toUpperCase();

const isRepeated = (digits: string) => /^(.)\1*$/.test(digits);

/**
 * The national ID of a person, کد ملی. Like all of these, it takes digits of any script, and spaces
 * and dashes between them. It tells whether a number can be right, not whether somebody has it.
 */
export function bsIsNationalId(text: string): boolean {
  const id = plain(text);
  if (!/^\d{10}$/.test(id) || isRepeated(id)) return false;
  return nationalIdCheck(id.slice(0, 9)) === Number(id[9]);
}

/** The national ID of a company or another legal entity, شناسه ملی. */
export function bsIsLegalId(text: string): boolean {
  const id = plain(text);
  if (!/^\d{11}$/.test(id) || isRepeated(id)) return false;
  const more = Number(id[9]) + 2;
  const weights = [29, 27, 23, 19, 17];
  const rest = sumOf(id.slice(0, 10), (digit, i) => (digit + more) * weights[i % 5]) % 11;
  return rest % 10 === Number(id[10]);
}

/** The 16 digits of a bank card. */
export function bsIsBankCard(text: string): boolean {
  const card = plain(text);
  if (!/^\d{16}$/.test(card) || isRepeated(card)) return false;
  return cardCheck(card.slice(0, 15)) === Number(card[15]);
}

/** The number of a bank account in Iran, شبا, with its `IR`. */
export function bsIsSheba(text: string): boolean {
  const sheba = plain(text);
  return /^IR\d{24}$/.test(sheba) && shebaRest(sheba.slice(4), sheba.slice(2, 4)) === 1;
}

/** Without the 0 or the code of the country. */
const phone = (text: string) => plain(text).replace(/^(?:(?:\+|00)980?|98(?=\d{10}$)|0)/, '');

/** A mobile number of Iran, with 0, `+98`, `0098` or nothing before it. */
export const bsIsIranMobile = (text: string): boolean => /^9\d{9}$/.test(phone(text));

/** Writes a mobile number in one way, to store or to call it: `09121234567`, or `+989121234567`. */
export function bsToIranMobile(text: string, form: 'national' | 'e164' = 'national') {
  return bsIsIranMobile(text) ? (form === 'e164' ? '+98' : '0') + phone(text) : null;
}

/** A telephone number that is no mobile one, with the code of its area. */
export const bsIsIranLandline = (text: string): boolean => /^[1-8]\d{9}$/.test(phone(text));

/** Ten digits. Whether there is such a place, only the post knows. */
export const bsIsIranPostalCode = (text: string): boolean => /^\d{10}$/.test(plain(text));

/**
 * A bank card or a Sheba in groups of four. In a page from right to left, put it into
 * `<bdi dir="ltr">`, or the groups change places.
 */
export const bsFormatBankNumber = (text: string): string =>
  plain(text).replace(/(.{4})(?=.)/g, '$1 ');
