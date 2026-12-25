import { Component, signal } from '@angular/core';
import { BsListbox, BsListboxOption } from '@whiteink/ngxb/listbox';

@Component({
  selector: 'app-horizontal-example',
  imports: [BsListbox, BsListboxOption],
  template: `
    <div bsListbox orientation="horizontal" aria-label="Size" [(value)]="size">
      @for (option of ['S', 'M', 'L', 'XL']; track option) {
        <div class="w-auto" [bsListboxOption]="option">{{ option }}</div>
      }
    </div>
  `,
})
export class HorizontalExample {
  protected readonly size = signal<string | null>('M');
}
