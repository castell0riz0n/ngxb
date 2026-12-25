import { Component, signal } from '@angular/core';
import { BsListbox, BsListboxOption } from '@whiteink/ngxb/listbox';

@Component({
  selector: 'app-basic-example',
  imports: [BsListbox, BsListboxOption],
  template: `
    <div bsListbox aria-label="Seat" [(value)]="seat">
      @for (option of seats; track option) {
        <div [bsListboxOption]="option">{{ option }}</div>
      }
      <div bsListboxOption="Upper deck" disabled>Upper deck (sold out)</div>
    </div>
    <p class="mt-3 mb-0">{{ seat() ?? 'No seat chosen' }}</p>
  `,
})
export class BasicExample {
  protected readonly seats = ['Window', 'Aisle', 'Table'];
  protected readonly seat = signal<string | null>('Aisle');
}
