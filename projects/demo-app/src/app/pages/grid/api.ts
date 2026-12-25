import type { ApiTable } from '../../shared/api-tables';

export const API: ApiTable[] = [
  {
    title: 'table[bsGrid]',
    text: 'Built on Angular Aria. Install @angular/aria and @angular/cdk in the version of your Angular. For a table that is only read, use .table alone: screen readers read that better. Give the grid an aria-label.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['enableSelection', 'boolean', 'false', 'Cells can be chosen.'],
      ['multi', 'boolean', 'false', 'More than one can be.'],
      [
        'selectionMode',
        "'follow' | 'explicit'",
        "'follow'",
        'Whether the cell with focus is the chosen one, or Enter, Space or a press chooses it.',
      ],
      [
        'rowWrap, colWrap',
        "'loop' | 'continuous' | 'nowrap'",
        "'loop'",
        'What comes after the last cell of a row or column: the first one of the same, that of the next, or nothing.',
      ],
      [
        'focusMode',
        "'roving' | 'activedescendant'",
        "'roving'",
        'Whether the cell or the table has focus.',
      ],
      ['disabled', 'boolean', 'false', 'Disables the whole grid.'],
      ['softDisabled', 'boolean', 'true', 'Whether the arrow keys stop at disabled cells too.'],
    ],
  },
  {
    title: 'td[bsGridCell], th[bsGridCell]',
    text: 'In a tr[bsGridRow]. A chosen cell has the class table-active.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      ['selected', 'boolean', 'false', 'Whether it is chosen. Use it with [( )].'],
      ['selectable', 'boolean', 'true', 'Whether it can be.'],
      ['disabled', 'boolean', 'false', 'It can be reached, but not chosen.'],
      [
        'role',
        "'gridcell' | 'columnheader' | 'rowheader'",
        'from its tag',
        'A th is a columnheader, or with scope="row" a rowheader.',
      ],
      ['rowSpan, colSpan', 'number', '1', 'How many rows and columns it takes.'],
      [
        'rowIndex, colIndex',
        'number',
        '',
        'Its place in the whole table, when only a part of that is on the page. A row has rowIndex too.',
      ],
      ['id', 'string', 'made up', 'The id of the element.'],
    ],
  },
  {
    title: '[bsGridCellWidget]',
    text: 'On a button, a link, or an element around a field. It takes focus in place of its cell.',
    columns: ['Name', 'Type', 'Default', 'Meaning'],
    codeColumns: 3,
    rows: [
      [
        'widgetType',
        "'simple' | 'complex' | 'editable'",
        "'simple'",
        'A complex one has the arrow keys for itself from Enter to Escape. An editable one also starts with a letter or digit and ends with Enter.',
      ],
      ['focusTarget', 'HTMLElement', '', 'The field in it that gets focus.'],
      ['disabled', 'boolean', 'false', 'Leaves the keys to the cell.'],
      ['activated, deactivated', 'output', '', 'It has got the keys, or given them back.'],
      ['id', 'string', 'made up', 'The id of the element.'],
    ],
  },
];
