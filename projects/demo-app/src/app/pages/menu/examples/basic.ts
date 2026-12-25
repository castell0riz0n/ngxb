import { Component, signal } from '@angular/core';
import { BsMenu, BsMenuToggle } from '@whiteink/ngxb/menu';

@Component({
  selector: 'app-basic-example',
  imports: [BsMenu, BsMenuToggle],
  template: `
    <button type="button" class="btn-solid theme-primary" [bsMenuToggle]="menu">Trip</button>
    <div bsMenu #menu="bsMenu">
      <button type="button" class="menu-item" (click)="last.set('Edit')">Edit</button>
      <button type="button" class="menu-item" (click)="last.set('Copy')">Copy</button>
      <button type="button" class="menu-item" disabled>Share</button>
      <hr class="menu-divider" />
      <button type="button" class="menu-item theme-danger" (click)="last.set('Cancel trip')">
        Cancel trip
      </button>
    </div>
    <p class="form-text" role="status">Last chosen: {{ last() ?? 'nothing' }}</p>
  `,
})
export class BasicExample {
  protected readonly last = signal<string | null>(null);
}
