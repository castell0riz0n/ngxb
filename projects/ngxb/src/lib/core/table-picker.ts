import { Component, computed, input, output, signal } from '@angular/core';
import { ɵBsInnerField } from './inner-field';

const ROWS = 6;
const COLUMNS = 8;
const MOST = 50;

export interface ɵBsTablePickerLabels {
  rows: string;
  columns: string;
  insert: string;
}

/** How large a new table is: two fields, and squares for the mouse that fill them. */
@Component({
  selector: 'bs-table-picker',
  imports: [ɵBsInnerField],
  template: `
    <div class="squares" aria-hidden="true" (pointerleave)="over.set(null)">
      @for (square of squares; track $index) {
        <span
          [class.is-on]="square.row <= shown().rows && square.column <= shown().columns"
          (pointerenter)="over.set({ rows: square.row, columns: square.column })"
          (click)="chosen.emit({ rows: square.row, columns: square.column })"
        ></span>
      }
    </div>
    <div class="fields">
      <label>
        {{ labels().rows }}
        <input
          bsInnerField
          #rowField
          class="form-control form-control-sm"
          type="number"
          min="1"
          [max]="most"
          [value]="rows()"
          (input)="rows.set(read(rowField))"
          (keydown.enter)="insert($event)"
        />
      </label>
      <label>
        {{ labels().columns }}
        <input
          bsInnerField
          #columnField
          class="form-control form-control-sm"
          type="number"
          min="1"
          [max]="most"
          [value]="columns()"
          (input)="columns.set(read(columnField))"
          (keydown.enter)="insert($event)"
        />
      </label>
      <button type="button" class="btn-solid theme-primary btn-sm" (click)="insert($event)">
        {{ labels().insert }}
      </button>
    </div>
  `,
  styles: `
    .squares {
      display: grid;
      grid-template-columns: repeat(${COLUMNS}, 1.25rem);
      justify-content: center;
      margin-block-end: 0.75rem;
    }
    .squares > span {
      block-size: 1.25rem;
      padding: 1px;
      cursor: pointer;
      background: var(--bs-border-color) content-box;
      outline: 1px solid transparent;
      outline-offset: -2px;
    }
    .squares > .is-on {
      background-color: var(--bs-primary-bg);
      outline-color: var(--bs-primary-bg);
    }
    .fields {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 0.5rem;
      inline-size: 12rem;
    }
    button {
      grid-column: 1 / -1;
    }
    @media (forced-colors: active) {
      .squares > .is-on {
        outline-color: Highlight;
      }
    }
  `,
})
export class ɵBsTablePicker {
  readonly labels = input.required<ɵBsTablePickerLabels>();
  readonly chosen = output<{ rows: number; columns: number }>();

  protected readonly most = MOST;
  protected readonly squares = Array.from({ length: ROWS * COLUMNS }, (_, i) => ({
    row: Math.floor(i / COLUMNS) + 1,
    column: (i % COLUMNS) + 1,
  }));
  protected readonly rows = signal(3);
  protected readonly columns = signal(3);
  /** Under the mouse. */
  protected readonly over = signal<{ rows: number; columns: number } | null>(null);
  protected readonly shown = computed(
    () => this.over() ?? { rows: this.rows(), columns: this.columns() },
  );

  protected read({ valueAsNumber }: HTMLInputElement): number {
    return Math.min(MOST, Math.max(1, Math.round(valueAsNumber) || 1));
  }

  protected insert(event: Event): void {
    // Enter would send the form around the editor.
    event.preventDefault();
    this.chosen.emit({ rows: this.rows(), columns: this.columns() });
  }
}
