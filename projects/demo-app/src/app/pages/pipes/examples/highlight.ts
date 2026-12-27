import { Component, signal } from '@angular/core';
import { BsHighlightPipe } from '@whiteink/ngxb/pipes';

@Component({
  selector: 'app-highlight-example',
  imports: [BsHighlightPipe],
  template: `
    <label class="form-label" for="highlight-query">Find</label>
    <input
      class="form-control mb-3"
      id="highlight-query"
      autocomplete="off"
      [value]="query()"
      (input)="query.set($any($event.target).value)"
    />
    <ul class="mb-0">
      @for (text of texts; track text) {
        <li [innerHTML]="text | bsHighlight: query()"></li>
      }
    </ul>
  `,
})
export class HighlightExample {
  protected readonly query = signal('zoe');
  protected readonly texts = ['Zoë Müller', 'Zoey Smith <zoey@example.com>', 'کتاب ۱۲۳'];
}
