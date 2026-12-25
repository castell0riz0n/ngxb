import { Component, input } from '@angular/core';

/** One table of a component’s API page. */
export interface ApiTable {
  title: string;
  text?: string;
  columns: string[];
  /** The first one or two cells of a row are code. */
  codeColumns: number;
  rows: string[][];
}

@Component({
  selector: 'app-api-tables',
  template: `
    @for (table of tables(); track table.title) {
      <h2 class="h4 mt-5">{{ table.title }}</h2>
      @if (table.text) {
        <p>{{ table.text }}</p>
      }
      <div class="scroll" tabindex="0" role="region" [attr.aria-label]="table.title">
        <table class="table">
          <thead>
            <tr>
              @for (column of table.columns; track column) {
                <th scope="col">{{ column }}</th>
              }
            </tr>
          </thead>
          <tbody>
            @for (row of table.rows; track row[0]) {
              <tr>
                @for (cell of row; track $index) {
                  <td>
                    @if ($index < table.codeColumns) {
                      <code dir="ltr">{{ cell }}</code>
                    } @else {
                      {{ cell }}
                    }
                  </td>
                }
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
  styles: `
    .scroll {
      overflow-x: auto;
    }
    td {
      min-inline-size: 9rem;
    }
  `,
})
export class ApiTables {
  readonly tables = input.required<ApiTable[]>();
}
