import { Component } from '@angular/core';
import { BsScrollSpy, BsScrollSpyLink } from '@whiteink/ngxb/scrollspy';

@Component({
  selector: 'app-pane-example',
  imports: [BsScrollSpy, BsScrollSpyLink],
  template: `
    <div class="d-flex gap-3" bsScrollSpy>
      <nav class="nav flex-column flex-shrink-0" aria-label="About the hotel">
        @for (part of parts; track part.id) {
          <a class="nav-link" [href]="'#' + part.id" [bsScrollSpyLink]="part.id">
            {{ part.name }}
          </a>
        }
      </nav>
      <div class="overflow-auto border rounded-5 p-3" style="height: 12rem" tabindex="0">
        @for (part of parts; track part.id) {
          <section [id]="part.id" class="pb-5">
            <h3 class="fs-lg">{{ part.name }}</h3>
            @for (line of part.text; track line) {
              <p>{{ line }}</p>
            }
          </section>
        }
      </div>
    </div>
  `,
})
export class PaneExample {
  protected readonly parts = [
    {
      id: 'rooms',
      name: 'Rooms',
      text: [
        'There are twelve rooms around the courtyard, and two on the roof.',
        'All of them have a window to the garden, a desk, and a kettle. The ones on the roof are reached by stairs only.',
      ],
    },
    {
      id: 'breakfast',
      name: 'Breakfast',
      text: [
        'Served from seven until eleven, in the courtyard when it is warm.',
        'Bread comes from the bakery next door. Tell us the evening before if there is something you do not eat.',
      ],
    },
    {
      id: 'arrival',
      name: 'Arrival',
      text: [
        'Rooms are ready from two o’clock. You can leave bags with us before that.',
        'The street is too narrow for cars, so ask the driver to stop at the square.',
      ],
    },
    { id: 'pets', name: 'Pets', text: ['Dogs are welcome.'] },
  ];
}
