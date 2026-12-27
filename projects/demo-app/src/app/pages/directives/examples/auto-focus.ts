import { Component, signal } from '@angular/core';
import { BsAutoFocus } from '@whiteink/ngxb/directives';

@Component({
  selector: 'app-auto-focus-example',
  imports: [BsAutoFocus],
  template: `
    @if (isEditing()) {
      <label class="form-label" for="auto-focus-name">Name of the boat</label>
      <input
        #field
        class="form-control"
        id="auto-focus-name"
        autocomplete="off"
        bsAutoFocus
        focusSelect
        [value]="name()"
        (keydown.enter)="goesBack.set(true); save(field.value)"
        (blur)="save(field.value)"
      />
    } @else {
      <span class="me-3">{{ name() }}</span>
      <button
        type="button"
        class="btn-outline theme-secondary"
        [bsAutoFocus]="goesBack()"
        (click)="goesBack.set(false); isEditing.set(true)"
      >
        Rename
      </button>
    }
  `,
})
export class AutoFocusExample {
  protected readonly isEditing = signal(false);
  /** After Enter, the focus goes back to the button. After a click elsewhere, it stays there. */
  protected readonly goesBack = signal(false);
  protected readonly name = signal('Albatross');

  protected save(name: string): void {
    this.name.set(name || this.name());
    this.isEditing.set(false);
  }
}
