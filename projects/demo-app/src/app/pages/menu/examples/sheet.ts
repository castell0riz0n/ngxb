import { Component, signal } from '@angular/core';
import { BsMenu, BsMenuToggle } from '@whiteink/ngxb/menu';

@Component({
  selector: 'app-sheet-example',
  imports: [BsMenu, BsMenuToggle],
  template: `
    <button type="button" class="btn-outline" [bsMenuToggle]="menu">Sort by {{ order() }}</button>
    <div bsMenu #menu="bsMenu" sheetOnMobile>
      @for (item of orders; track item) {
        <button type="button" class="menu-item" (click)="order.set(item)">{{ item }}</button>
      }
    </div>
  `,
})
export class SheetExample {
  protected readonly orders = ['date', 'name', 'price'];
  protected readonly order = signal('date');
}
