import { Component, signal } from '@angular/core';
import { BsListbox, BsListboxOption } from '@whiteink/ngxb/listbox';

@Component({
  selector: 'app-groups-example',
  imports: [BsListbox, BsListboxOption],
  template: `
    <div bsListbox aria-label="Station" [(value)]="station">
      @for (group of groups; track group.country) {
        <div role="group" [attr.aria-label]="group.country">
          <div class="list-group-item small fw-semibold" aria-hidden="true">
            {{ group.country }}
          </div>
          @for (name of group.stations; track name) {
            <div [bsListboxOption]="name">{{ name }}</div>
          }
        </div>
      }
    </div>
  `,
})
export class GroupsExample {
  protected readonly groups = [
    { country: 'Austria', stations: ['Graz', 'Linz', 'Vienna'] },
    { country: 'Switzerland', stations: ['Basel', 'Bern', 'Zurich'] },
  ];
  protected readonly station = signal<string | null>(null);
}
