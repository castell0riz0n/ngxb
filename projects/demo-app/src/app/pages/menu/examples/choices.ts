import { Component, signal } from '@angular/core';
import { BsMenu, BsMenuToggle } from '@whiteink/ngxb/menu';

@Component({
  selector: 'app-choices-example',
  imports: [BsMenu, BsMenuToggle],
  template: `
    <button type="button" class="btn-outline theme-secondary" [bsMenuToggle]="menu">
      Columns ({{ chosen().length }})
    </button>
    <div bsMenu autoClose="outside" #menu="bsMenu">
      <span class="menu-header" id="columns">Columns</span>
      @for (column of columns; track column) {
        <button
          type="button"
          class="menu-item"
          [class.selected]="chosen().includes(column)"
          [attr.aria-pressed]="chosen().includes(column)"
          (click)="toggle(column)"
        >
          {{ column }}
          <span class="menu-item-check" aria-hidden="true">✓</span>
        </button>
      }
    </div>
  `,
})
export class ChoicesExample {
  protected readonly columns = ['Date', 'Destination', 'Price'];
  protected readonly chosen = signal(['Date', 'Destination']);

  protected toggle(column: string): void {
    this.chosen.update((chosen) =>
      chosen.includes(column) ? chosen.filter((other) => other !== column) : [...chosen, column],
    );
  }
}
