import { Component, signal } from '@angular/core';
import { BsContextMenu, BsContextMenuItem } from '@whiteink/ngxb/context-menu';

@Component({
  selector: 'app-sheet-example',
  imports: [BsContextMenu],
  template: `
    <button type="button" class="btn-outline theme-secondary" sheetOnMobile [bsContextMenu]="items">
      Rest your finger here
    </button>
    <p class="mt-3 mb-0" role="status">{{ last() }}</p>
  `,
})
export class SheetExample {
  protected readonly last = signal('Nothing chosen yet.');
  protected readonly items: BsContextMenuItem[] = ['Answer', 'Forward', 'Archive'].map((label) => ({
    label,
    action: () => this.last.set(`${label} was chosen.`),
  }));
}
