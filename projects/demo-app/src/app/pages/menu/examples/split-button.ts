import { Component } from '@angular/core';
import { BsMenu, BsMenuToggle } from '@whiteink/ngxb/menu';

@Component({
  selector: 'app-split-button-example',
  imports: [BsMenu, BsMenuToggle],
  template: `
    <div class="btn-group" #group>
      <button type="button" class="btn-solid theme-primary">Book</button>
      <button type="button" class="btn-solid theme-primary menu-toggle-split" [bsMenuToggle]="menu">
        <span aria-hidden="true">▾</span>
        <span class="visually-hidden">More ways to book</span>
      </button>
      <div bsMenu [anchor]="group" #menu="bsMenu">
        <button type="button" class="menu-item">Book and pay later</button>
        <button type="button" class="menu-item">Hold for a day</button>
      </div>
    </div>
  `,
})
export class SplitButtonExample {}
