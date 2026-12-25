import { Grid, GridCell, GridCellWidget, GridRow } from '@angular/aria/grid';
import { Directive, ElementRef, inject } from '@angular/core';
import { ɵELEMENT_DIRECTIONALITY, ɵsetInput } from '@whiteink/ngxb/aria';
import { ɵinjectForcedColors } from '@whiteink/ngxb';

/** A table in which the arrow keys move from cell to cell. */
@Directive({
  selector: 'table[bsGrid]',
  hostDirectives: [
    {
      directive: Grid,
      inputs: [
        'enableSelection',
        'multi',
        'selectionMode',
        'focusMode',
        'rowWrap',
        'colWrap',
        'disabled',
        'softDisabled',
      ],
    },
  ],
  providers: [ɵELEMENT_DIRECTIONALITY],
  host: { class: 'table' },
})
export class BsGrid {}

/** A row, also in the head of the table. */
@Directive({
  selector: 'tr[bsGridRow]',
  hostDirectives: [{ directive: GridRow, inputs: ['rowIndex'] }],
})
export class BsGridRow {}

/** A cell. A `th` tells screen readers what it is the head of. */
@Directive({
  selector: 'td[bsGridCell], th[bsGridCell]',
  hostDirectives: [
    {
      directive: GridCell,
      inputs: [
        'id',
        'role',
        'rowSpan',
        'colSpan',
        'rowIndex',
        'colIndex',
        'disabled',
        'selectable',
        'selected',
      ],
      outputs: ['selectedChange'],
    },
  ],
  host: { '[class.table-active]': 'aria.selected()' },
})
export class BsGridCell {
  protected readonly aria = inject(GridCell);

  constructor() {
    ɵinjectForcedColors();
    const element = inject<ElementRef<HTMLTableCellElement>>(ElementRef).nativeElement;
    if (element.tagName !== 'TH') return;
    ɵsetInput(this.aria.role, element.scope === 'row' ? 'rowheader' : 'columnheader');
  }
}

/** The button, link or field of a cell. It takes focus in place of the cell. */
@Directive({
  selector: '[bsGridCellWidget]',
  hostDirectives: [
    {
      directive: GridCellWidget,
      inputs: ['id', 'widgetType', 'disabled', 'focusTarget'],
      outputs: ['activated', 'deactivated'],
    },
  ],
  // Aria only knows Latin letters and digits as the start of typing.
  host: { '(beforeinput)': 'aria.activate()' },
})
export class BsGridCellWidget {
  protected readonly aria = inject(GridCellWidget);
}
