import { Component, signal } from '@angular/core';
import { BsSortable, BsSortableHandle, BsSortableItem } from '@whiteink/ngxb/sortable';

interface Stop {
  id: number;
  name: string;
}

@Component({
  selector: 'app-horizontal-example',
  imports: [BsSortable, BsSortableHandle, BsSortableItem],
  template: `
    <div
      class="d-flex gap-2 overflow-auto p-1"
      role="list"
      aria-label="Stops of the ferry"
      orientation="horizontal"
      [itemLabel]="nameOf"
      [(bsSortable)]="stops"
    >
      @for (stop of stops(); track stop.id) {
        <div class="chip flex-shrink-0" role="listitem" [bsSortableItem]="stop">
          <button bsSortableHandle class="btn-text btn-icon btn-sm">
            <i class="bi bi-grip-vertical" aria-hidden="true"></i>
          </button>
          {{ stop.name }}
        </div>
      }
    </div>
  `,
})
export class HorizontalExample {
  protected readonly stops = signal<readonly Stop[]>(
    ['Bergen', 'Bremen', 'Porto', 'Split'].map((name, id) => ({ id, name })),
  );
  protected readonly nameOf = ({ name }: Stop) => name;
}
