import { Component, computed, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { bsFixKeyboardLayout } from '@whiteink/ngxb/persian';

@Component({
  selector: 'app-keyboard-example',
  imports: [FormsModule],
  template: `
    <label class="form-label" for="keyboard-search">Search</label>
    <input
      class="form-control"
      id="keyboard-search"
      type="search"
      name="search"
      dir="auto"
      autocomplete="off"
      [(ngModel)]="query"
    />
    @if (meant(); as text) {
      <p class="mt-2 mb-0">
        Did you mean
        <button type="button" class="btn-link" (click)="query.set(text)">
          <bdi>{{ text }}</bdi></button
        >?
      </p>
    }
  `,
})
export class KeyboardExample {
  protected readonly query = signal('sghl');
  protected readonly meant = computed(() => {
    const query = this.query().trim();
    if (!query) return '';
    return bsFixKeyboardLayout(query, /[a-z]/i.test(query) ? 'fa' : 'en');
  });
}
