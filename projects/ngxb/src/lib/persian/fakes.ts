import { cardCheck, nationalIdCheck, shebaRest } from './checksums';

const digits = (seed: number, length: number) =>
  String(Math.abs(Math.trunc(seed)))
    .padStart(length, '0')
    .slice(-length);

/** A national ID that passes the check, for tests and examples. The same `seed` gives the same one. */
export function bsFakeNationalId(seed: number): string {
  // All the same digits would not pass.
  const nine = `01${digits(seed, 7)}`;
  return nine + nationalIdCheck(nine);
}

/** A card that passes the check. It begins with six zeros, as no card of a bank does. */
export function bsFakeBankCard(seed: number): string {
  const fifteen = `0000001${digits(seed, 8)}`;
  return fifteen + cardCheck(fifteen);
}

/** A Sheba that passes the check, of the bank 000, which there is not. */
export function bsFakeSheba(seed: number): string {
  const account = digits(seed, 15).padStart(22, '0');
  return `IR${String(98 - shebaRest(account, '00')).padStart(2, '0')}${account}`;
}
