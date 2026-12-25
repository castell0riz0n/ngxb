import { Component, signal } from '@angular/core';
import {
  BsMenu,
  BsMenuCheck,
  BsMenuRadio,
  BsMenuRadioGroup,
  BsMenuToggle,
} from '@whiteink/ngxb/menu';

@Component({
  selector: 'app-choices-example',
  imports: [BsMenu, BsMenuCheck, BsMenuRadio, BsMenuRadioGroup, BsMenuToggle],
  template: `
    <button type="button" class="btn-outline theme-secondary" [bsMenuToggle]="menu">List</button>
    <div bsMenu autoClose="outside" #menu="bsMenu">
      <button [(bsMenuCheck)]="price">
        Price <span class="menu-item-check" aria-hidden="true">✓</span>
      </button>
      <button [(bsMenuCheck)]="date">
        Date <span class="menu-item-check" aria-hidden="true">✓</span>
      </button>
      <hr class="menu-divider" />
      <div aria-label="Order" [(bsMenuRadioGroup)]="order">
        @for (option of orders; track option) {
          <button [bsMenuRadio]="option">
            {{ option }} <span class="menu-item-check" aria-hidden="true">✓</span>
          </button>
        }
      </div>
    </div>
    <p class="mt-3 mb-0">
      Price: {{ price() ? 'yes' : 'no' }}, date: {{ date() ? 'yes' : 'no' }}, {{ order() }}
    </p>
  `,
})
export class ChoicesExample {
  protected readonly price = signal(true);
  protected readonly date = signal(false);
  protected readonly orders = ['Newest first', 'Oldest first'];
  protected readonly order = signal(this.orders[0]);
}
