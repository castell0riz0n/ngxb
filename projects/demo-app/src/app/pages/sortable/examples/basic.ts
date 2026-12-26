import { Component, signal } from '@angular/core';
import { BsSortable, BsSortableHandle, BsSortableItem } from '@whiteink/ngxb/sortable';

@Component({
  selector: 'app-basic-example',
  imports: [BsSortable, BsSortableHandle, BsSortableItem],
  template: `
    <ol class="list-group" style="max-inline-size: 24rem" [(bsSortable)]="tasks">
      @for (task of tasks(); track task) {
        <li class="list-group-item d-flex align-items-center gap-2" [bsSortableItem]="task">
          <button bsSortableHandle class="btn-text btn-icon btn-sm">
            <i class="bi bi-grip-vertical" aria-hidden="true"></i>
          </button>
          {{ task }}
        </li>
      }
    </ol>
    <p class="mt-3 mb-0">First: {{ tasks()[0] }}</p>
  `,
})
export class BasicExample {
  protected readonly tasks = signal<readonly string[]>([
    'Water the plants',
    'Answer the letter',
    'Repair the lamp',
    'Buy bread',
  ]);
}
