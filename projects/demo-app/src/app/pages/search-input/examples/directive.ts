import { Component, signal } from '@angular/core';
import { BsSearchInput } from '@whiteink/ngxb/search-input';

@Component({
  selector: 'app-directive-example',
  imports: [BsSearchInput],
  template: `
    <label class="form-label" for="order">Order number, press / to come here</label>
    <input
      id="order"
      type="search"
      class="form-control"
      bsSearchInput
      shortcut="/"
      debounce="600"
      (searchChange)="last.set($event)"
    />
    <p class="mt-3 mb-0">Searched for: {{ last() || 'nothing' }}</p>
  `,
})
export class DirectiveExample {
  protected readonly last = signal('');
}
