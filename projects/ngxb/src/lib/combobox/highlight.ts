import { Component, computed, input } from '@angular/core';
import { ɵnormalize as normalize } from '@whiteink/ngxb';

/** Writes a text, and marks what was searched for in it. */
@Component({
  selector: '[bsHighlight]',
  // Bound texts, or the spaces of this template would show between the letters.
  template: `
    @for (part of parts(); track $index) {
      @if (part.isMatch) {
        <mark class="p-0" [textContent]="part.text"></mark>
      } @else {
        <span [textContent]="part.text"></span>
      }
    }
  `,
})
export class BsHighlight {
  readonly text = input.required<string>({ alias: 'bsHighlight' });
  readonly query = input('');

  protected readonly parts = computed(() => split(this.text(), normalize(this.query().trim())));
}

/** @internal */
export function split(text: string, query: string): { text: string; isMatch: boolean }[] {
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
