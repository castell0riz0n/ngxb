import { Component, signal } from '@angular/core';
import { BsContextMenu } from '@whiteink/ngxb/context-menu';
import { BsMenu, BsMenuToggle } from '@whiteink/ngxb/menu';

@Component({
  selector: 'app-template-example',
  imports: [BsContextMenu, BsMenu, BsMenuToggle],
  template: `
    <div class="d-flex gap-2">
      @for (name of names; track name) {
        <button
          type="button"
          class="btn-outline theme-secondary"
          [bsContextMenu]="menu"
          [bsContextMenuData]="name"
        >
          {{ name }}
        </button>
      }
    </div>
    <p class="mt-3 mb-0" role="status">{{ last() }}</p>

    <ng-template #menu let-name>
      <div class="menu-header">{{ name }}</div>
      <button type="button" class="menu-item" (click)="last.set('Called ' + name)">
        <i class="bi bi-telephone menu-item-icon" aria-hidden="true"></i>
        <span class="menu-item-content">
          Call
          <span class="menu-item-description">On the mobile phone</span>
        </span>
      </button>
      <div class="submenu">
        <button type="button" class="menu-item" [bsMenuToggle]="write">Write</button>
        <div bsMenu #write="bsMenu">
          <button type="button" class="menu-item" (click)="last.set('Mail to ' + name)">
            Mail
          </button>
          <button type="button" class="menu-item" (click)="last.set('Letter to ' + name)">
            Letter
          </button>
        </div>
      </div>
    </ng-template>
  `,
})
export class TemplateExample {
  protected readonly names = ['Sara', 'Omid'];
  protected readonly last = signal('Right click a name.');
}
