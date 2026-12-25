import { Component, signal } from '@angular/core';
import { BsMenubar, BsMenubarItem, BsMenubarMenu } from '@whiteink/ngxb/menubar';

@Component({
  selector: 'app-basic-example',
  imports: [BsMenubar, BsMenubarItem, BsMenubarMenu],
  template: `
    <div bsMenubar aria-label="Notes">
      <div>
        <button [bsMenubarItem]="noteMenu">Note</button>
        <div bsMenubarMenu #noteMenu="bsMenubarMenu">
          <button bsMenubarItem (click)="last.set('New')">New</button>
          <button bsMenubarItem disabled>Restore</button>
          <hr class="menu-divider" />
          <div class="submenu">
            <button [bsMenubarItem]="shareMenu">Share</button>
            <div bsMenubarMenu #shareMenu="bsMenubarMenu">
              <button bsMenubarItem (click)="last.set('Send by mail')">Send by mail</button>
              <button bsMenubarItem (click)="last.set('Copy the link')">Copy the link</button>
            </div>
          </div>
        </div>
      </div>
      <div>
        <button [bsMenubarItem]="editMenu">Edit</button>
        <div bsMenubarMenu #editMenu="bsMenubarMenu">
          <button bsMenubarItem (click)="last.set('Undo')">Undo</button>
          <button bsMenubarItem (click)="last.set('Redo')">Redo</button>
        </div>
      </div>
      <button bsMenubarItem (click)="last.set('Help')">Help</button>
    </div>
    <p class="mt-3 mb-0">Last choice: {{ last() || 'none' }}</p>
  `,
})
export class BasicExample {
  protected readonly last = signal('');
}
