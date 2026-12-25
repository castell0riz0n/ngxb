const isDigit = (code: number) => /\p{Nd}/u.test(String.fromCodePoint(code));

/** Turns the digits of any script, such as Persian and Arabic, into 0 to 9. */
export function ɵtoPlainDigits(text: string): string {
  return text.replace(/(?!\d)\p{Nd}/gu, (digit) => {
    const code = digit.codePointAt(0)!;
    // Unicode has them from 0 to 9, one set right after another in places.
    let first = code;
    while (isDigit(first - 1)) first--;
    return String((code - first) % 10);
  });
}
