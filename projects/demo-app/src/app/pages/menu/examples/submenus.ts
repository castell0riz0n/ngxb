import { Component } from '@angular/core';
import { BsMenu, BsMenuToggle } from '@whiteink/ngxb/menu';

@Component({
  selector: 'app-submenus-example',
  imports: [BsMenu, BsMenuToggle],
  template: `
    <button type="button" class="btn-outline theme-secondary" [bsMenuToggle]="menu">File</button>
    <div bsMenu #menu="bsMenu">
      <button type="button" class="menu-item">New</button>
      <div class="submenu">
        <button type="button" class="menu-item" [bsMenuToggle]="open">Open recent</button>
        <div bsMenu #open="bsMenu">
          <button type="button" class="menu-item">Budget</button>
          <button type="button" class="menu-item">Guests</button>
        </div>
      </div>
      <div class="submenu">
        <button type="button" class="menu-item" [bsMenuToggle]="export">Export</button>
        <div bsMenu #export="bsMenu">
          <button type="button" class="menu-item">PDF</button>
          <div class="submenu">
            <button type="button" class="menu-item" [bsMenuToggle]="image">Image</button>
            <div bsMenu #image="bsMenu">
              <button type="button" class="menu-item">PNG</button>
              <button type="button" class="menu-item">SVG</button>
            </div>
          </div>
        </div>
      </div>
      <hr class="menu-divider" />
      <button type="button" class="menu-item">Print</button>
    </div>
  `,
})
export class SubmenusExample {}
