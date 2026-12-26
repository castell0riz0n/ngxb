import { Component, signal } from '@angular/core';
import { BsCellEdit, BsColumn, BsDataGrid, BsEditCell } from '@whiteink/ngxb/table';

interface Item {
  id: number;
  item: string;
  shelf: string;
  pieces: number;
  checked: string | null;
  isLocked?: boolean;
}

@Component({
  selector: 'app-editing-example',
  imports: [BsColumn, BsDataGrid, BsEditCell],
  template: `
    <bs-data-grid
      aria-label="Stock"
      [data]="items()"
      [rowId]="byId"
      [paginate]="false"
      (cellEdit)="save($event)"
    >
      <ng-container bsColumn="item" header="Item" sortable [editable]="isOpen" />
      <ng-container
        bsColumn="shelf"
        header="Shelf"
        type="select"
        [filterOptions]="shelves"
        [editable]="isOpen"
      />
      <ng-container bsColumn="pieces" header="Pieces" type="number" [editable]="isOpen">
        <ng-template [bsEditCell]="items()" let-item let-commit="commit" let-cancel="cancel">
          <div class="btn-group btn-group-sm">
            <button
              type="button"
              class="btn-outline theme-secondary"
              aria-label="One less"
              (click)="commit(item.pieces - 1)"
            >
              −
            </button>
            <button
              type="button"
              class="btn-outline theme-secondary"
              aria-label="One more"
              (click)="commit(item.pieces + 1)"
            >
              +
            </button>
            <button type="button" class="btn-outline theme-secondary" (click)="cancel()">
              Close
            </button>
          </div>
        </ng-template>
      </ng-container>
      <ng-container bsColumn="checked" header="Counted on" type="date" [editable]="isOpen" />
    </bs-data-grid>
    <p class="mt-3 mb-0" role="status">{{ said() }}</p>
  `,
})
export class EditingExample {
  protected readonly items = signal<Item[]>([
    { id: 1, item: 'Rope', shelf: 'a', pieces: 12, checked: '2026-12-01' },
    { id: 2, item: 'Lamp', shelf: 'b', pieces: 1, checked: null },
    { id: 3, item: 'Anchor', shelf: 'a', pieces: 3, checked: '2026-11-20', isLocked: true },
    { id: 4, item: 'Compass', shelf: 'c', pieces: 7, checked: '2026-12-15' },
  ]);
  protected readonly shelves = [
    { value: 'a', label: 'By the door' },
    { value: 'b', label: 'Under the window' },
    { value: 'c', label: 'Cellar' },
  ];
  protected readonly said = signal('The anchor is locked.');
  protected readonly byId = (item: Item) => item.id;
  protected readonly isOpen = (item: Item) => !item.isLocked;

  protected async save({ row, field, value, revert }: BsCellEdit<Item>): Promise<void> {
    this.said.set('Saving');
    // Here, your app would ask its server. The cell shows the new value meanwhile.
    await new Promise((resolve) => setTimeout(resolve, 600));
    if (value === '' || Number(value) < 0) {
      revert();
      this.said.set(`${row.item}: the server does not take this.`);
      return;
    }
    this.items.update((all) =>
      all.map((one) => (one.id === row.id ? { ...one, [field]: value } : one)),
    );
    this.said.set(`${row.item} is saved.`);
  }
}
