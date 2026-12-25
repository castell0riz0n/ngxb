import { Component, computed, signal } from '@angular/core';
import { BsGrid, BsGridCell, BsGridRow } from '@whiteink/ngxb/grid';

@Component({
  selector: 'app-selection-example',
  imports: [BsGrid, BsGridCell, BsGridRow],
  template: `
    <table
      bsGrid
      enableSelection
      multi
      class="table-bordered text-center w-auto mb-0"
      aria-label="Seats"
      selectionMode="explicit"
    >
      <tbody>
        @for (row of rows; track row) {
          <tr bsGridRow>
            @for (seat of row; track seat.name) {
              <td bsGridCell [disabled]="seat.taken" [(selected)]="seat.chosen">
                @if (seat.taken) {
                  <s>{{ seat.name }}</s>
                } @else {
                  {{ seat.name }}
                }
              </td>
            }
          </tr>
        }
      </tbody>
    </table>
    <p class="mt-3 mb-0">{{ chosen() || 'No seat chosen' }}</p>
  `,
})
export class SelectionExample {
  protected readonly rows = [1, 2, 3].map((row) =>
    ['A', 'B', 'C', 'D'].map((letter) => ({
      name: letter + row,
      taken: row === 2 && letter === 'B',
      chosen: signal(false),
    })),
  );
  protected readonly chosen = computed(() =>
    this.rows
      .flat()
      .filter((seat) => seat.chosen())
      .map((seat) => seat.name)
      .join(', '),
  );
}
