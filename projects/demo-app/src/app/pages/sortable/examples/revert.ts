import { Component, inject, signal } from '@angular/core';
import {
  BsSortable,
  BsSortableHandle,
  BsSortableItem,
  BsSortableMove,
} from '@whiteink/ngxb/sortable';
import { BsToastService } from '@whiteink/ngxb/toast';

@Component({
  selector: 'app-revert-example',
  imports: [BsSortable, BsSortableHandle, BsSortableItem],
  template: `
    <ol
      class="list-group"
      style="max-inline-size: 24rem"
      [(bsSortable)]="chapters"
      (moved)="save($event)"
    >
      @for (chapter of chapters(); track chapter) {
        <li class="list-group-item d-flex align-items-center gap-2" [bsSortableItem]="chapter">
          <span class="flex-grow-1">{{ chapter }}</span>
          <button bsSortableHandle class="btn-text btn-icon btn-sm">
            <i class="bi bi-list" aria-hidden="true"></i>
          </button>
        </li>
      }
    </ol>
  `,
})
export class RevertExample {
  private readonly toasts = inject(BsToastService);
  protected readonly chapters = signal<readonly string[]>(['Beginning', 'Middle', 'End']);

  protected save({ item, to, revert }: BsSortableMove<string>): void {
    if (item === 'End' && to < 2) {
      revert();
      this.toasts.show('The end has to stay at the end.', { variant: 'danger' });
      return;
    }
    this.toasts.show(`“${item}” is chapter ${to + 1} now.`, {
      action: { label: 'Undo', run: revert },
    });
  }
}
