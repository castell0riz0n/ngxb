import { Component, signal } from '@angular/core';
import {
  BsSortable,
  BsSortableHandle,
  BsSortableItem,
  BsSortableTransfer,
} from '@whiteink/ngxb/sortable';

interface Task {
  id: number;
  title: string;
  owner?: string;
}
interface Column {
  id: string;
  title: string;
}

@Component({
  selector: 'app-board-example',
  imports: [BsSortable, BsSortableHandle, BsSortableItem],
  template: `
    <div class="board" orientation="horizontal" [(bsSortable)]="columns" [itemLabel]="titleOf">
      @for (column of columns(); track column.id) {
        <section class="column border rounded p-2" [bsSortableItem]="column">
          <h3 class="fs-md d-flex align-items-center justify-content-between">
            {{ column.title }}
            <button bsSortableHandle class="btn-text btn-icon btn-sm">
              <i class="bi bi-arrows" aria-hidden="true"></i>
            </button>
          </h3>
          <ul
            class="tasks list-unstyled m-0"
            group="tasks"
            [listId]="column.id"
            [listLabel]="column.title"
            [bsSortable]="tasks()[column.id]"
            (bsSortableChange)="setTasks(column.id, $event)"
            [itemLabel]="titleOf"
            [canReceive]="column.id === 'done' ? hasOwner : anything"
            (transferred)="tell($event)"
          >
            @for (task of tasks()[column.id]; track task.id) {
              <li class="d-flex align-items-center border rounded p-2" [bsSortableItem]="task">
                <span class="flex-grow-1">
                  {{ task.title }}
                  <small class="d-block fg-2">{{ task.owner ?? 'Nobody yet' }}</small>
                </span>
                <button bsSortableHandle class="btn-text btn-icon btn-sm">
                  <i class="bi bi-list" aria-hidden="true"></i>
                </button>
              </li>
            }
          </ul>
        </section>
      }
    </div>
    <p class="form-text">{{ last() }}</p>
  `,
  styles: `
    .board {
      display: flex;
      gap: 1rem;
      overflow-x: auto;
      padding: 0.25rem;
    }
    .column {
      flex: 1 0 11rem;
      background-color: var(--bs-bg-body);
    }
    .tasks {
      display: grid;
      gap: 0.5rem;
      align-content: start;
      /* So that an empty one can be hit. */
      min-block-size: 4rem;
    }
  `,
})
export class BoardExample {
  protected readonly columns = signal<readonly Column[]>([
    { id: 'open', title: 'Open' },
    { id: 'doing', title: 'In progress' },
    { id: 'done', title: 'Done' },
  ]);
  protected readonly tasks = signal<Record<string, readonly Task[]>>({
    open: [
      { id: 1, title: 'Order chairs', owner: 'Mina' },
      { id: 2, title: 'Book the hall' },
      { id: 3, title: 'Print the programme', owner: 'Jonas' },
    ],
    doing: [{ id: 4, title: 'Invite the parents', owner: 'Sara' }],
    done: [],
  });
  protected readonly last = signal('Nothing has moved yet.');

  protected readonly titleOf = ({ title }: { title: string }) => title;
  protected readonly hasOwner = ({ owner }: Task) => owner !== undefined;
  protected readonly anything = () => true;

  protected setTasks(column: string, tasks: readonly Task[]): void {
    this.tasks.update((all) => ({ ...all, [column]: tasks }));
  }

  /** The place to save it. `revert()` puts it back when that fails. */
  protected tell({ item, fromList, toList, to }: BsSortableTransfer<Task>): void {
    this.last.set(`“${item.title}” went from ${fromList} to ${toList}, place ${to + 1}.`);
  }
}
