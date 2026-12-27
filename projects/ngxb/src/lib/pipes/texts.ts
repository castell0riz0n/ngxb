import { inject, Pipe, PipeTransform } from '@angular/core';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { ɵinitials, ɵinjectLocale, ɵnormalize, ɵnumberFormat, ɵsplitMatches } from '@whiteink/ngxb';
import { ɵMask } from '@whiteink/ngxb/mask';

export interface BsTruncateOptions {
  /** Where it may be cut. Default `'character'`. */
  by?: 'character' | 'word';
  /** What stands in place of the rest. Default `'…'`. */
  ellipsis?: string;
}

/**
 * The beginning of a text, with `…` after it. An emoji or a letter with its marks is one character,
 * and is not cut. To fit a text into a box, Bootstrap’s `.text-truncate` is better.
 */
@Pipe({ name: 'bsTruncate' })
export class BsTruncatePipe implements PipeTransform {
  transform(
    text: string | null | undefined,
    length = 100,
    { by = 'character', ellipsis = '…' }: BsTruncateOptions = {},
  ): string {
    if (!text || text.length <= length) return text ?? '';
    const characters = Array.from(new Intl.Segmenter().segment(text), ({ segment }) => segment);
    if (characters.length <= length) return text;
    let start = characters.slice(0, Math.max(0, length)).join('');
    // Not in the middle of a word, unless there is only one.
    if (by === 'word' && /\S/.test(characters[length])) start = start.replace(/\s+\S*$/, '');
    return start.trimEnd() + ellipsis;
  }
}

const ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};
const escape = (text: string) => text.replace(/[&<>"']/g, (sign) => ENTITIES[sign]);

/**
 * Marks what people searched for: `<span [innerHTML]="name | bsHighlight: query"></span>`. It finds
 * it as the lists of this library do, without regard to case, accents or the script of digits. HTML
 * in the text is shown and not run, and Angular checks the result as always.
 */
@Pipe({ name: 'bsHighlight' })
export class BsHighlightPipe implements PipeTransform {
  transform(text: string | null | undefined, query: string | null | undefined): string {
    return ɵsplitMatches(text ?? '', ɵnormalize(query ?? '').trim())
      .map(({ text, isMatch }) => (isMatch ? `<mark>${escape(text)}</mark>` : escape(text)))
      .join('');
  }
}

/** The first letters of the first and the last name: `Ada Lovelace` is `AL`. */
@Pipe({ name: 'bsInitials' })
export class BsInitialsPipe implements PipeTransform {
  transform(name: string | null | undefined): string {
    return ɵinitials(name ?? '');
  }
}

/**
 * **Dangerous.** Lets Angular show HTML without checking it, so scripts in it run with all that the
 * person may do. Only for HTML that you wrote yourself, or that your server has cleaned. Never for
 * what people typed, and not needed for plain formatting: `[innerHTML]` alone shows that safely.
 */
@Pipe({ name: 'bsSafeHtml' })
export class BsSafeHtmlPipe implements PipeTransform {
  private readonly sanitizer = inject(DomSanitizer);

  transform(html: string | null | undefined): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(html ?? '');
  }
}

const masks = new Map<string, ɵMask>();

/**
 * Writes a text into a pattern, as `bsMask` does in a field: `0` is a digit, `A` a letter and `*`
 * either. Such as `{{ '1234567890' | bsMask: '(000) 000-0000' }}`. What does not fit is left out.
 */
@Pipe({ name: 'bsMask' })
export class BsMaskPipe implements PipeTransform {
  transform(value: string | number | null | undefined, pattern: string): string {
    let mask = masks.get(pattern);
    if (!mask) masks.set(pattern, (mask = new ɵMask(pattern)));
    return mask.format(mask.fit(mask.read(String(value ?? ''))));
  }
}

/**
 * Joins a list, without what is empty. `and` and `or` do it as in a sentence: `a, b, and c`. Of
 * objects, name the property: `{{ people | bsJoin: 'and' : 'name' }}`.
 */
@Pipe({ name: 'bsJoin' })
export class BsJoinPipe implements PipeTransform {
  private readonly locale = ɵinjectLocale();

  transform<T>(
    items: readonly T[] | null | undefined,
    separator: 'and' | 'or' | (string & {}) = ', ',
    of?: keyof T | ((item: T) => unknown),
  ): string {
    const texts = (items ?? []).flatMap((item) => {
      const value = typeof of === 'function' ? of(item) : of === undefined ? item : item?.[of];
      return value == null || value === '' ? [] : String(value);
    });
    if (separator !== 'and' && separator !== 'or') return texts.join(separator);
    const type = separator === 'and' ? 'conjunction' : 'disjunction';
    return new Intl.ListFormat(this.locale, { type }).format(texts);
  }
}

/** `other` is for all that the rest does not name. `=0` and the like are for exactly that number. */
export type BsPluralForms = Partial<Record<Intl.LDMLPluralRule | `=${number}`, string>> & {
  other: string;
};

export interface BsPluralOptions {
  /** Default is the `locale` of the app. */
  locale?: string;
  /** `ordinal` is for 1st, 2nd and 3rd. */
  type?: Intl.PluralRuleType;
}

/**
 * The right form for a number, by the rules of the language. `#` is the number:
 * `{{ 3 | bsPlural: { '=0': 'No files', one: '# file', other: '# files' } }}`.
 */
@Pipe({ name: 'bsPlural' })
export class BsPluralPipe implements PipeTransform {
  private readonly locale = ɵinjectLocale();

  transform(
    count: number | null | undefined,
    forms: BsPluralForms,
    { locale = this.locale, type }: BsPluralOptions = {},
  ): string {
    if (count == null) return '';
    const rule = new Intl.PluralRules(locale, { type }).select(count);
    const form = forms[`=${count}`] ?? forms[rule] ?? forms.other;
    return form.replaceAll('#', () => ɵnumberFormat(locale).format(count));
  }
}
