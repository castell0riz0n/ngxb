export const sumOf = (digits: string, weigh: (digit: number, index: number) => number) =>
  [...digits].reduce((sum, digit, i) => sum + weigh(Number(digit), i), 0);

/** The last digit of a national ID, from the nine before it. */
export function nationalIdCheck(nine: string): number {
  const rest = sumOf(nine, (digit, i) => digit * (10 - i)) % 11;
  return rest < 2 ? rest : 11 - rest;
}

/** What makes the sum of a card right. */
export const cardCheck = (fifteen: string): number =>
  (10 -
    (sumOf(fifteen, (digit, i) => (i % 2 ? digit : digit > 4 ? digit * 2 - 9 : digit * 2)) % 10)) %
  10;

/** The rest that the bank account behind a Sheba leaves. */
export const shebaRest = (account: string, check: string): number =>
  // Letters count as 10 to 35, so IR is 1827. The number is too long to be exact at once.
  [...`${account}1827${check}`].reduce((rest, digit) => (rest * 10 + Number(digit)) % 97, 0);
