import { ɵtoPlainDigits } from '@whiteink/ngxb';

const KINDS: Record<string, RegExp> = { '0': /\d/, A: /\p{L}/u, '*': /[\p{L}\d]/u };
const SIGN = /[\p{L}\d]/u;

/** A place that someone fills, or a sign that stands there anyway. */
type Part = { kind: RegExp } | { fixed: string };

/**
 * Text in a pattern: `0` is a digit, `A` a letter, `*` either of them. Anything else is written as
 * it stands, and so is what follows a `\`.
 */
export class ɵMask {
  private readonly parts: readonly Part[];
  private readonly kinds: readonly RegExp[];
  /** What stands before the first place. */
  private readonly prefix: string;

  constructor(pattern: string) {
    this.parts = [...pattern.matchAll(/\\(.)|(.)/gsu)].map(([, escaped, sign]) =>
      sign in KINDS && !escaped ? { kind: KINDS[sign] } : { fixed: escaped ?? sign },
    );
    this.kinds = this.parts.flatMap((part) => ('kind' in part ? part.kind : []));
    const first = this.parts.findIndex((part) => 'kind' in part);
    this.prefix = this.parts
      .slice(0, first)
      .map((part) => ('fixed' in part ? part.fixed : ''))
      .join('');
  }

  get length(): number {
    return this.kinds.length;
  }

  get isNumeric(): boolean {
    return this.kinds.every((kind) => kind === KINDS['0']);
  }

  /** The signs of a text that was pasted or set, without what the pattern writes by itself. */
  read(text: string): string {
    const plain = ɵtoPlainDigits(text).trim();
    // It may begin like the pattern by chance, as `48` does in `48 000`.
    if (this.fit(plain) === plain) return plain;
    const signs = this.signs(plain);
    const prefix = this.signs(this.prefix);
    const hasPrefix =
      !!prefix &&
      signs.startsWith(prefix) &&
      (plain.startsWith(this.prefix.trim()) || signs.length > this.length);
    return hasPrefix ? signs.slice(prefix.length) : signs;
  }

  /** Letters and digits only. */
  signs(text: string): string {
    return [...ɵtoPlainDigits(text)].filter((sign) => SIGN.test(sign)).join('');
  }

  /** Leaves out what does not belong where it would stand, and what is too much. */
  fit(signs: string): string {
    let fitting = '';
    let place = 0;
    for (const sign of signs) {
      if (!this.kinds[place]?.test(sign)) continue;
      fitting += sign;
      place++;
    }
    return fitting;
  }

  /** Writes the signs into the pattern, as far as they go. */
  format(signs: string): string {
    return this.write([...signs]).text;
  }

  /** How many signs stand before a place in the text. */
  count(signs: string, place: number): number {
    return this.write([...signs]).places.filter((at) => at < place).length;
  }

  /** The place in the text after this many signs. */
  place(signs: string, count: number): number {
    return count ? this.write([...signs]).places[count - 1] + 1 : 0;
  }

  private write(signs: string[]): { text: string; places: number[] } {
    const places: number[] = [];
    let text = '';
    let waiting = '';
    for (const part of this.parts) {
      if ('fixed' in part) {
        waiting += part.fixed;
      } else {
        if (places.length === signs.length) return { text, places };
        text += waiting;
        waiting = '';
        places.push(text.length);
        text += signs[places.length - 1];
      }
    }
    // What stands at the end, once it is full.
    return { text: signs.length ? text + waiting : '', places };
  }
}
