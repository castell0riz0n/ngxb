import { Component, signal } from '@angular/core';
import { BsMenu, BsMenuToggle } from '@whiteink/ngxb/menu';

@Component({
  selector: 'app-shortcuts-example',
  imports: [BsMenu, BsMenuToggle],
  host: { '(document:keydown.control.shift.e)': 'save($event)' },
  template: `
    <button type="button" class="btn-outline theme-secondary" [bsMenuToggle]="menu">Ticket</button>
    <div bsMenu #menu="bsMenu">
      <button
        type="button"
        class="menu-item"
        aria-keyshortcuts="Control+Shift+E"
        (click)="save($event)"
      >
        Export <kbd class="ms-auto" aria-hidden="true">Ctrl+Shift+E</kbd>
      </button>
    </div>
    <p class="mt-3 mb-0">Exported {{ times() }} times</p>
  `,
})
export class ShortcutsExample {
  protected readonly times = signal(0);

  protected save(event: Event): void {
    event.preventDefault();
    this.times.update((times) => times + 1);
  }
}
