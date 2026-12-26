import { Component, signal } from '@angular/core';
import { BsColumn, BsDataGrid, BsFooterCell, BsGridToolbar } from '@whiteink/ngxb/table';

interface Shift {
  id: number;
  name: string;
  team: string;
  berth: string;
  hours: number;
}

const NAMES = ['Ines', 'Jonas', 'Karim', 'Lena', 'Mika', 'Nour', 'Olga', 'Pavel'];
const TEAMS = ['Crane', 'Mooring', 'Gate'];

@Component({
  selector: 'app-groups-example',
  imports: [BsColumn, BsDataGrid, BsFooterCell, BsGridToolbar],
  template: `
    <bs-data-grid
      #grid="bsDataGrid"
      aria-label="Shifts"
      [data]="shifts"
      [rowId]="byId"
      [pageSize]="10"
      [groupBy]="by()"
    >
      <ng-container bsColumn="name" header="Name" sortable />
      <ng-container bsColumn="team" header="Team" sortable />
      <ng-container bsColumn="berth" header="Berth" sortable />
      <ng-container bsColumn="hours" header="Hours" type="number" sortable aggregate="sum">
        <ng-template bsFooterCell let-total>{{ total }} h</ng-template>
      </ng-container>
      <ng-template bsGridToolbar>
        <div class="btn-group btn-group-sm" role="group" aria-label="Group by">
          @for (one of choices; track one.field) {
            <button
              type="button"
              class="btn-outline theme-secondary"
              [class.active]="by() === one.field"
              [attr.aria-pressed]="by() === one.field"
              (click)="by.set(one.field)"
            >
              {{ one.text }}
            </button>
          }
        </div>
        <button
          type="button"
          class="btn-text theme-secondary btn-sm"
          [disabled]="!by()"
          (click)="grid.collapseAll()"
        >
          Only the totals
        </button>
        <button
          type="button"
          class="btn-text theme-secondary btn-sm"
          [disabled]="!by()"
          (click)="grid.expandAll()"
        >
          All rows
        </button>
      </ng-template>
    </bs-data-grid>
  `,
})
export class GroupsExample {
  protected readonly by = signal<string | null>('team');
  protected readonly choices = [
    { field: 'team', text: 'By team' },
    { field: 'berth', text: 'By berth' },
    { field: null, text: 'No groups' },
  ];
  protected readonly shifts: Shift[] = Array.from({ length: 24 }, (_, index) => ({
    id: index,
    name: NAMES[index % 8],
    team: TEAMS[(index * 5) % 3],
    berth: ['North', 'Middle', 'South'][(index >> 1) % 3],
    hours: 4 + ((index * 7) % 5),
  }));
  protected readonly byId = (shift: Shift) => shift.id;
}
