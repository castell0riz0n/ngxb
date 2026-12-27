import { Command, EditorState, Selection, TextSelection } from 'prosemirror-state';
import {
  addColumnAfter,
  addColumnBefore,
  addRowAfter,
  addRowBefore,
  cellAround,
  CellSelection,
  deleteColumn,
  deleteRow,
  deleteTable,
  findTable,
  goToNextCell,
  isInTable,
  mergeCells,
  nextCell,
  selectedRect,
  splitCell,
  toggleHeader,
} from 'prosemirror-tables';
import type { EditorSchema } from './schema';
import type { BsRichEditorTableAction } from './types';

const tableAt = ({ selection }: EditorState) => findTable(selection.$from);

/** In the first row are headers. `size` is such as `3x2`, rows first. */
const insertTable =
  (size: string): Command =>
  (state, dispatch, view) => {
    const [rows, columns] = size.split('x').map(Number);
    const { nodes } = state.schema as EditorSchema;
    if (isInTable(state) || !(rows > 0) || !(columns > 0)) return false;
    const { $from } = state.selection;
    if ($from.parent.type.spec.code) return false;
    if (!dispatch) return true;
    // As the line where the caret is.
    const { node } = view?.domAtPos($from.pos) ?? {};
    const element = node instanceof Element ? node : node?.parentElement;
    const dir = element ? getComputedStyle(element).direction : 'ltr';
    const rowOf = (type: typeof nodes.table_cell) =>
      nodes.table_row.create(
        null,
        Array.from({ length: columns }, () => type.createAndFill()!),
      );
    const table = nodes.table.create(
      { dir },
      Array.from({ length: rows }, (_, row) => rowOf(row ? nodes.table_cell : nodes.table_header)),
    );
    const { tr } = state;
    tr.replaceSelectionWith(table);
    // It has found a place near the caret, and that is where the last step ends.
    let start = 0;
    tr.doc.descendants((it, pos) => {
      if (it === table) start = pos;
      return !start;
    });
    dispatch(tr.setSelection(Selection.near(tr.doc.resolve(start + 1))).scrollIntoView());
    return true;
  };

const setDir =
  (dir: 'ltr' | 'rtl'): Command =>
  (state, dispatch) => {
    const table = tableAt(state);
    if (table) dispatch?.(state.tr.setNodeAttribute(table.pos, 'dir', dir));
    return !!table;
  };

/** For a table at the beginning, or for two in a row. */
const addLine =
  (side: 'after' | 'before'): Command =>
  (state, dispatch) => {
    const table = tableAt(state);
    if (!table) return false;
    const pos = table.pos + (side === 'after' ? table.node.nodeSize : 0);
    const { tr, schema } = state;
    tr.insert(pos, schema.nodes['paragraph'].create());
    dispatch?.(tr.setSelection(TextSelection.create(tr.doc, pos + 1)).scrollIntoView());
    return true;
  };

const ACTIONS: Record<BsRichEditorTableAction, Command> = {
  rowBefore: addRowBefore,
  rowAfter: addRowAfter,
  columnBefore: addColumnBefore,
  columnAfter: addColumnAfter,
  merge: (state, dispatch) =>
    mergeCells(
      state,
      dispatch &&
        ((tr) => {
          // The whole cell is selected now, and the next letter would replace it.
          const { $headCell } = tr.selection as CellSelection;
          const end = $headCell.pos + $headCell.nodeAfter!.nodeSize - 1;
          dispatch(tr.setSelection(Selection.near(tr.doc.resolve(end), -1)));
        }),
    ),
  split: splitCell,
  headerRow: toggleHeader('row'),
  headerColumn: toggleHeader('column'),
  ltr: setDir('ltr'),
  rtl: setDir('rtl'),
  lineBefore: addLine('before'),
  lineAfter: addLine('after'),
  deleteRow,
  deleteColumn,
  deleteTable,
};
/** As the menu shows them, in groups. */
export const TABLE_ACTIONS: readonly (readonly BsRichEditorTableAction[])[] = [
  ['rowBefore', 'rowAfter', 'columnBefore', 'columnAfter'],
  ['merge', 'split', 'headerRow', 'headerColumn'],
  ['ltr', 'rtl', 'lineBefore', 'lineAfter'],
  ['deleteRow', 'deleteColumn', 'deleteTable'],
];

/** `value` is a size for a new table, or what to do with the one at the caret. */
export function tableCommand(value: string | number | undefined): Command {
  if (value === undefined)
    return (state, dispatch, view) =>
      (isInTable(state) && !dispatch) || insertTable('3x3')(state, dispatch, view);
  return Object.hasOwn(ACTIONS, value)
    ? ACTIONS[value as BsRichEditorTableAction]
    : insertTable(`${value}`);
}

export const isTable = (state: EditorState): boolean => isInTable(state);

/** How large the table at the caret is. */
export function tableSize(state: EditorState): { rows: number; columns: number } | null {
  if (!isInTable(state)) return null;
  const { map } = selectedRect(state);
  return { rows: map.height, columns: map.width };
}

/** From the last cell, Tab goes to a new row. */
export const nextCellOrRow: Command = (state, dispatch, view) => {
  if (goToNextCell(1)(state, dispatch)) return true;
  if (!dispatch || !view) return isInTable(state);
  addRowAfter(state, dispatch);
  return goToNextCell(1)(view.state, dispatch);
};
export const previousCell: Command = (state, dispatch) => goToNextCell(-1)(state, dispatch) || true;

/**
 * An arrow to the side goes to the cell that is on that side. prosemirror-tables takes the right one
 * for the next one, which is wrong in a table from right to left, and where a text goes against it.
 */
const sideways =
  (side: 'left' | 'right', selects: boolean): Command =>
  (state, dispatch, view) => {
    const { selection, doc, tr } = state;
    const table = isInTable(state) && tableAt(state);
    if (!table || !view) return false;
    const step = (side === 'left') === (table.node.attrs['dir'] === 'rtl') ? 1 : -1;
    const isCells = selection instanceof CellSelection;
    const $cell = isCells ? selection.$headCell : cellAround(selection.$head);
    if (!$cell) return false;
    const end = $cell.pos + $cell.nodeAfter!.nodeSize;
    if (!isCells) {
      const { $head } = selection;
      const { node } = view.domAtPos($head.pos);
      const line = node instanceof Element ? node : node.parentElement!;
      const isForward = (side === 'left') === (getComputedStyle(line).direction === 'rtl');
      const edge = isForward
        ? Selection.near(doc.resolve(end - 1), -1).head
        : Selection.near(doc.resolve($cell.pos + 1), 1).head;
      if ($head.pos !== edge || !view.endOfTextblock(side)) return false;
    }
    if (selects) {
      const $next = nextCell($cell, 'horiz', step);
      if (!$next && !isCells) return false;
      const $anchor = isCells ? selection.$anchorCell : $cell;
      dispatch?.(tr.setSelection(new CellSelection($anchor, $next ?? $cell)).scrollIntoView());
    } else {
      if (!selection.empty && !isCells) return false;
      const target = isCells
        ? Selection.near(doc.resolve($cell.pos + 1), 1)
        : step > 0
          ? Selection.near(doc.resolve(end), 1)
          : Selection.near($cell, -1);
      dispatch?.(tr.setSelection(target).scrollIntoView());
    }
    return true;
  };

export const TABLE_KEYMAP: Record<string, Command> = {
  ArrowLeft: sideways('left', false),
  ArrowRight: sideways('right', false),
  'Shift-ArrowLeft': sideways('left', true),
  'Shift-ArrowRight': sideways('right', true),
  // There is no line in it to be split.
  Enter: ({ selection }) => selection instanceof CellSelection,
};
