import { Component, computed, input } from '@angular/core';
import { ɵnormalize as normalize, ɵsplitMatches } from '@whiteink/ngxb';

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

  protected readonly parts = computed(() =>
    ɵsplitMatches(this.text(), normalize(this.query().trim())),
  );
}
