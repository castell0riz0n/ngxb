import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BsNavOverflow } from '@whiteink/ngxb/nav-overflow';

@Component({
  selector: 'app-keep-example',
  imports: [BsNavOverflow, RouterLink],
  template: `
    <nav aria-label="Components" style="max-width: 22rem">
      <div bsNavOverflow moreText="Other pages">
        <ul class="nav">
          <li class="nav-item"><a class="nav-link fg-body" routerLink="/dialog">Dialog</a></li>
          <li class="nav-item"><a class="nav-link fg-body" routerLink="/drawer">Drawer</a></li>
          <li class="nav-item"><a class="nav-link fg-body" routerLink="/tooltip">Tooltip</a></li>
          <li class="nav-item nav-overflow-keep">
            <a class="nav-link fg-body" routerLink="/menu">Menu</a>
          </li>
        </ul>
      </div>
    </nav>
  `,
})
export class KeepExample {}
