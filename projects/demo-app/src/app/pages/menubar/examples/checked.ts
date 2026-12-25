import { Component, signal } from '@angular/core';
import { BsMenubar, BsMenubarItem, BsMenubarMenu } from '@whiteink/ngxb/menubar';

@Component({
  selector: 'app-checked-example',
  imports: [BsMenubar, BsMenubarItem, BsMenubarMenu],
  template: `
    <div bsMenubar aria-label="Look of the text">
      <div>
        <button [bsMenubarItem]="viewMenu">View</button>
        <div bsMenubarMenu #viewMenu="bsMenubarMenu">
          <button bsMenubarItem [checked]="lines()" (click)="lines.set(!lines())">
            Line below <i class="bi bi-check menu-item-check"></i>
          </button>
          <hr class="menu-divider" />
          <div role="group" aria-label="Size">
            @for (option of sizes; track option.name) {
              <button
                bsMenubarItem
                role="menuitemradio"
                [checked]="size() === option"
                (click)="size.set(option)"
              >
                {{ option.name }} <i class="bi bi-check menu-item-check"></i>
              </button>
            }
          </div>
        </div>
      </div>
    </div>
    <p class="mt-3 mb-0" [class]="size().class" [class.border-bottom]="lines()">
      The train leaves at nine.
    </p>
  `,
})
export class CheckedExample {
  protected readonly sizes = [
    { name: 'Small', class: 'fs-sm' },
    { name: 'Normal', class: 'fs-md' },
    { name: 'Large', class: 'fs-lg' },
  ];
  protected readonly size = signal(this.sizes[1]);
  protected readonly lines = signal(true);
}
