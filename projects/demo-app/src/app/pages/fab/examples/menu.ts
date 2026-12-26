import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { BsFab, BsFabAction, BsFabMenu } from '@whiteink/ngxb/fab';

@Component({
  selector: 'app-menu-example',
  imports: [BsFab, BsFabAction, BsFabMenu, RouterLink],
  template: `
    <div class="box position-relative border rounded-3 p-3">
      <p class="mb-0" role="status">{{ last() }}</p>
      <bs-fab-menu scope="container" sheetOnMobile>
        <button class="btn-solid theme-primary" aria-label="Add something" bsFab>
          <i class="bi bi-plus-lg" aria-hidden="true"></i>
        </button>
        <button
          class="btn-solid theme-success"
          bsFabAction
          label="Photo"
          (click)="last.set('A photo')"
        >
          <i class="bi bi-camera" aria-hidden="true"></i>
        </button>
        <button class="btn-solid theme-warning" bsFabAction label="Film" disabled>
          <i class="bi bi-film" aria-hidden="true"></i>
        </button>
        <a class="btn-solid theme-secondary" bsFabAction label="To the menus" routerLink="/menu">
          <i class="bi bi-list" aria-hidden="true"></i>
        </a>
      </bs-fab-menu>
    </div>
  `,
  styles: `
    .box {
      block-size: 20rem;
    }
  `,
})
export class MenuExample {
  protected readonly last = signal('Nothing yet');
}
