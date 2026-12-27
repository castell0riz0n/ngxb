import {
  chainCommands,
  createParagraphNear,
  exitCode,
  liftEmptyBlock,
  newlineInCode,
  setBlockType,
  splitBlockAs,
  toggleMark,
  wrapIn,
} from 'prosemirror-commands';
import { redo, undo } from 'prosemirror-history';
import { Attrs, Mark, MarkType, Node, NodeType, ResolvedPos } from 'prosemirror-model';
import { liftListItem, sinkListItem, splitListItem, wrapInList } from 'prosemirror-schema-list';
import {
  Command,
  EditorState,
  NodeSelection,
  Selection,
  TextSelection,
  Transaction,
} from 'prosemirror-state';
import { insertPoint, liftTarget } from 'prosemirror-transform';
import { ownsDir } from './html';
import { isTable, nextCellOrRow, previousCell, tableCommand } from './tables';
import type { Align, MarkName, NodeName } from './schema';
import type { BsRichEditorDir, BsRichEditorTool } from './types';

/** The level of a heading, the class of a colour, a language, or a sign. */
type ToolValue = string | number;

const nodeOf = (state: EditorState, name: NodeName): NodeType => state.schema.nodes[name];
const markOf = (state: EditorState, name: MarkName): MarkType => state.schema.marks[name];

const MARKS: Partial<Record<BsRichEditorTool, [MarkName, Attrs?]>> = {
  bold: ['strong'],
  italic: ['em'],
  underline: ['underline'],
  strike: ['strike'],
  sub: ['subscript'],
  sup: ['superscript'],
  code: ['code'],
  inlineLtr: ['direction', { dir: 'ltr' }],
  inlineRtl: ['direction', { dir: 'rtl' }],
  bdi: ['isolate'],
};
const LISTS: Partial<Record<BsRichEditorTool, NodeName>> = {
  bulletList: 'bullet_list',
  orderedList: 'ordered_list',
  taskList: 'task_list',
};
const ALIGNS: Partial<Record<BsRichEditorTool, Align | null>> = {
  alignStart: null,
  alignCenter: 'center',
  alignEnd: 'end',
  alignJustify: 'justify',
};
const DIRS: Partial<Record<BsRichEditorTool, BsRichEditorDir>> = {
  dirLtr: 'ltr',
  dirRtl: 'rtl',
  dirAuto: 'auto',
};

/** Goes from the caret outwards, until something is found. */
function closest<T>(
  $pos: ResolvedPos,
  find: (node: Node, pos: number, parent: Node) => T | null | undefined | false,
): T | null {
  for (let depth = $pos.depth; depth > 0; depth--) {
    const found = find($pos.node(depth), $pos.before(depth), $pos.node(depth - 1));
    if (found) return found;
  }
  return null;
}
const isCell = (node: Node): boolean => !!node.type.spec['tableRole']?.endsWith('cell');
const isList = (node: Node): boolean => !!node.type.spec.group?.split(' ').includes('list');

/** Every line and every picture that is selected, or that the caret is in. */
function blocksIn(doc: Node, { ranges }: Selection): ResolvedPos[] {
  const found: ResolvedPos[] = [];
  for (const { $from, $to } of ranges)
    doc.nodesBetween($from.pos, $to.pos, (node, pos) => {
      if (node.isTextblock) found.push(doc.resolve(pos + 1));
      else if (node.isBlock && node.isAtom) found.push(doc.resolve(pos));
    });
  return found;
}

/** Where a block is that has an attribute for all that is in it. */
function ownersIn(
  doc: Node,
  selection: Selection,
  owns: (node: Node, parent: Node) => boolean,
): Set<number> {
  const found = new Set<number>();
  for (const $pos of blocksIn(doc, selection)) {
    const { nodeAfter } = $pos;
    if (nodeAfter?.isBlock && owns(nodeAfter, $pos.parent)) {
      found.add($pos.pos);
      continue;
    }
    const owner = closest($pos, (node, pos, parent) => owns(node, parent) && { pos });
    if (owner) found.add(owner.pos);
  }
  return found;
}
const dirOwnersIn = (doc: Node, selection: Selection) => ownersIn(doc, selection, ownsDir);
/** In a table, that is the whole cell. */
const alignOwnersIn = (doc: Node, selection: Selection) =>
  ownersIn(
    doc,
    selection,
    (node, parent) => !!node.type.spec.attrs?.['align'] && (isCell(node) || !isCell(parent)),
  );

/** Of the paragraph, list, quote or cell that the caret is in. */
export function dirAt({ doc, selection }: EditorState): BsRichEditorDir | null {
  const [pos] = dirOwnersIn(doc, selection);
  return pos === undefined ? null : doc.nodeAt(pos)!.attrs['dir'];
}

/** What goes into a list or a quote, or comes out of it, keeps the direction that it had. */
const keepDir =
  (command: Command): Command =>
  (state, dispatch, view) => {
    const dir = dirAt(state);
    const send = (tr: Transaction) => {
      for (const pos of dirOwnersIn(tr.doc, tr.selection))
        if (!tr.doc.nodeAt(pos)!.attrs['dir']) tr.setNodeAttribute(pos, 'dir', dir);
      dispatch!(tr);
    };
    return command(state, dispatch && dir ? send : dispatch, view);
  };

const setOn =
  (attribute: string, value: unknown, owners: typeof dirOwnersIn): Command =>
  ({ doc, selection, tr }, dispatch) => {
    const found = owners(doc, selection);
    for (const pos of found) tr.setNodeAttribute(pos, attribute, value);
    dispatch?.(tr);
    return found.size > 0;
  };

/** The first mark of a type that is selected, or that what is typed next will have. */
export function markAt({ doc, selection, storedMarks }: EditorState, type: MarkType): Mark | null {
  if (selection.empty) {
    const marks = storedMarks ?? selection.$from.marks();
    return type.isInSet(marks) ?? null;
  }
  let found: Mark | undefined;
  for (const { $from, $to } of selection.ranges)
    doc.nodesBetween($from.pos, $to.pos, (node) => {
      if (!found && node.isInline) found = type.isInSet(node.marks);
    });
  return found ?? null;
}

/** Puts a mark on, in place of another one of its type. The same again takes it off. */
const setMark =
  (type: MarkType, attrs: Attrs | null | undefined): Command =>
  (state, dispatch, view) => {
    // It knows where a mark may be.
    if (!toggleMark(type)(state, undefined, view)) return false;
    if (!dispatch) return true;
    const mark = attrs && type.create(attrs);
    const isOff = !mark || !!markAt(state, type)?.eq(mark);
    const { tr, selection } = state;
    if (selection.empty) dispatch(isOff ? tr.removeStoredMark(type) : tr.addStoredMark(mark));
    else {
      for (const { $from, $to } of selection.ranges)
        if (isOff) tr.removeMark($from.pos, $to.pos, type);
        else tr.addMark($from.pos, $to.pos, mark);
      dispatch(tr.scrollIntoView());
    }
    return true;
  };

const listAt = ({ selection }: EditorState) =>
  closest(selection.$from, (node, pos) => isList(node) && { node, pos });

const liftItem: Command = keepDir((state, dispatch) =>
  chainCommands(liftListItem(nodeOf(state, 'task_item')), liftListItem(nodeOf(state, 'list_item')))(
    state,
    dispatch,
  ),
);
const sinkItem: Command = (state, dispatch) =>
  chainCommands(sinkListItem(nodeOf(state, 'task_item')), sinkListItem(nodeOf(state, 'list_item')))(
    state,
    dispatch,
  );

const toggleList =
  (name: NodeName): Command =>
  (state, dispatch) => {
    const type = nodeOf(state, name);
    const list = listAt(state);
    if (!list) return keepDir(wrapInList(type))(state, dispatch);
    if (list.node.type === type) return liftItem(state, dispatch);
    // Another kind of list. Nothing in it moves, so the caret can stay.
    const itemType = nodeOf(state, name === 'task_list' ? 'task_item' : 'list_item');
    const items = list.node.children.map((item) => itemType.create(null, item.content));
    const { tr, selection } = state;
    tr.replaceWith(
      list.pos,
      list.pos + list.node.nodeSize,
      type.create({ dir: list.node.attrs['dir'] }, items),
    );
    if (selection instanceof TextSelection)
      tr.setSelection(TextSelection.create(tr.doc, selection.anchor, selection.head));
    dispatch?.(tr);
    return true;
  };

const toggleQuote: Command = (state, dispatch) => {
  const type = nodeOf(state, 'blockquote');
  const { $from, $to } = state.selection;
  if (!closest($from, (node) => node.type === type)) return keepDir(wrapIn(type))(state, dispatch);
  const range = $from.blockRange($to, (node) => node.type === type);
  const target = range && liftTarget(range);
  if (!range || target == null) return false;
  return keepDir((_, send) => {
    send?.(state.tr.lift(range, target).scrollIntoView());
    return true;
  })(state, dispatch);
};

/** Keeps the direction and the place in the line. */
const setBlock =
  (name: NodeName, attrs?: Attrs): Command =>
  (state, dispatch) => {
    const { attrs: old } = state.selection.$from.parent;
    const kept = { dir: old['dir'] ?? null, align: old['align'] ?? null };
    return keepDir(setBlockType(nodeOf(state, name), { ...kept, ...attrs }))(state, dispatch);
  };

const setCode =
  (language: ToolValue | undefined): Command =>
  (state, dispatch) => {
    const { parent } = state.selection.$from;
    const isCode = parent.type === nodeOf(state, 'code_block');
    return isCode && (language === undefined || language === parent.attrs['language'])
      ? setBlockType(nodeOf(state, 'paragraph'))(state, dispatch)
      : setBlockType(nodeOf(state, 'code_block'), { language: language ?? '' })(state, dispatch);
  };

const clear: Command = (state, dispatch) => {
  const { tr, selection, doc } = state;
  const link = markOf(state, 'link');
  for (const { $from, $to } of selection.ranges) {
    for (const type of Object.values(state.schema.marks))
      if (type !== link) tr.removeMark($from.pos, $to.pos, type);
    tr.setBlockType($from.pos, $to.pos, nodeOf(state, 'paragraph'), ({ attrs }) => ({
      dir: attrs['dir'] ?? null,
    }));
  }
  for (const pos of alignOwnersIn(doc, selection)) tr.setNodeAttribute(pos, 'align', null);
  dispatch?.(tr.setStoredMarks([]).scrollIntoView());
  return true;
};

/** So that people can write on. */
const putCaretBehind = (tr: Transaction, pos: number): Transaction => {
  const { paragraph } = tr.doc.type.schema.nodes;
  if (!tr.doc.resolve(pos).nodeAfter) tr.insert(pos, paragraph.create());
  return tr.setSelection(Selection.near(tr.doc.resolve(pos))).scrollIntoView();
};

const insertRule: Command = (state, dispatch) => {
  const { tr } = state;
  tr.replaceSelectionWith(nodeOf(state, 'horizontal_rule').create());
  dispatch?.(putCaretBehind(tr, tr.selection.to));
  return tr.docChanged;
};

export function imageAt({ selection }: EditorState): { node: Node; pos: number } | null {
  return selection instanceof NodeSelection && selection.node.type.name === 'image'
    ? { node: selection.node, pos: selection.from }
    : null;
}

/** A picture is a block. It stands beside the paragraph that somebody writes in. */
export function placeForImage({ doc, schema, selection: { $to } }: EditorState): number {
  return insertPoint(doc, $to.pos, schema.nodes['image']) ?? $to.after();
}

/** Changes the one that is selected, or puts a new one in. `null` takes it away. */
export const setImage =
  (attrs: Attrs | null): Command =>
  (state, dispatch) => {
    const { tr } = state;
    const old = imageAt(state);
    if (!attrs) tr.deleteSelection();
    else if (old) {
      tr.setNodeMarkup(old.pos, null, { ...old.node.attrs, ...attrs });
      tr.setSelection(NodeSelection.create(tr.doc, old.pos));
    } else {
      const pos = placeForImage(state);
      const image = nodeOf(state, 'image').create(attrs);
      putCaretBehind(tr.insert(pos, image), pos + image.nodeSize);
    }
    dispatch?.(tr);
    return true;
  };

/** A link to a file, with its name. */
export const insertFile =
  (href: string, name: string): Command =>
  (state, dispatch) => {
    const link = markOf(state, 'link').create({ href, isFile: true });
    const { tr, schema } = state;
    dispatch?.(tr.replaceSelectionWith(schema.text(name, [link]), false).scrollIntoView());
    return true;
  };

const insertText =
  (text: string): Command =>
  (state, dispatch) => {
    dispatch?.(state.tr.insertText(text).scrollIntoView());
    return true;
  };

const never: Command = () => false;

/** What a button does. Without a `dispatch`, it only tells whether it could. */
export function commandOf(tool: BsRichEditorTool, value?: ToolValue): Command {
  if (tool in LISTS) return toggleList(LISTS[tool]!);
  if (tool in ALIGNS) return setOn('align', ALIGNS[tool], alignOwnersIn);
  if (tool in DIRS) return setOn('dir', DIRS[tool], dirOwnersIn);
  const mark = MARKS[tool];
  if (mark)
    return (state, ...rest) => setMark(markOf(state, mark[0]), mark[1] ?? {})(state, ...rest);
  switch (tool) {
    case 'undo':
      return undo;
    case 'redo':
      return redo;
    case 'heading':
      return value ? setBlock('heading', { level: value }) : setBlock('paragraph');
    case 'color':
      return (state, ...rest) =>
        setMark(markOf(state, 'color'), value ? { class: value } : null)(state, ...rest);
    case 'highlight':
      return (state, ...rest) =>
        setMark(
          markOf(state, 'highlight'),
          value === '' ? null : { class: value === 'mark' ? null : (value ?? null) },
        )(state, ...rest);
    case 'clear':
      return clear;
    case 'indent':
      return sinkItem;
    case 'outdent':
      return liftItem;
    case 'quote':
      return toggleQuote;
    case 'codeBlock':
      return setCode(value);
    case 'table':
      return tableCommand(value);
    case 'rule':
      return insertRule;
    case 'image':
      return (state) => !!state.selection.$to.depth || !!imageAt(state);
    case 'attachment':
    case 'link':
      return (state) => toggleMark(markOf(state, 'link'))(state);
    case 'insertMark':
      return value ? insertText(`${value}`) : (state) => state.selection.$from.parent.inlineContent;
    default:
      return never;
  }
}

/** What the caret is in: `true`, or which one of several. */
export function activeValue(state: EditorState, tool: BsRichEditorTool): ToolValue | boolean {
  const { $from } = state.selection;
  if (tool in LISTS) return listAt(state)?.node.type.name === LISTS[tool];
  if (tool in DIRS) return dirAt(state) === DIRS[tool];
  if (tool in ALIGNS) {
    const [pos] = alignOwnersIn(state.doc, state.selection);
    return pos !== undefined && state.doc.nodeAt(pos)!.attrs['align'] === ALIGNS[tool];
  }
  const mark = MARKS[tool];
  if (mark) {
    const type = markOf(state, mark[0]);
    return !!markAt(state, type)?.eq(type.create(mark[1]));
  }
  switch (tool) {
    case 'heading':
      return $from.parent.type.name === 'heading' ? $from.parent.attrs['level'] : 0;
    case 'color':
      return markAt(state, markOf(state, 'color'))?.attrs['class'] ?? '';
    case 'highlight': {
      const highlight = markAt(state, markOf(state, 'highlight'));
      return highlight ? (highlight.attrs['class'] ?? 'mark') : '';
    }
    case 'link':
      return !!linkAt(state);
    case 'image':
      return !!imageAt(state);
    case 'table':
      return isTable(state);
    case 'quote':
      return !!closest($from, (node) => node.type.name === 'blockquote');
    case 'codeBlock':
      return $from.parent.type.name === 'code_block' && $from.parent.attrs['language'];
    default:
      return false;
  }
}

/** The link at the caret, and how far it goes. */
export function linkAt(state: EditorState): { mark: Mark; from: number; to: number } | null {
  const type = markOf(state, 'link');
  const { $from, empty } = state.selection;
  const { parent } = $from;
  // With a selection, what is behind its beginning counts.
  const isIn = (node: Node | null) => (node ? type.isInSet(node.marks) : undefined);
  const mark = isIn($from.nodeAfter) ?? (empty ? isIn($from.nodeBefore) : undefined);
  if (!mark) return null;
  let from = $from.start();
  let found: { from: number; to: number } | undefined;
  for (const child of parent.children) {
    const to = from + child.nodeSize;
    if (mark.isInSet(child.marks)) {
      if (found?.to === from) found.to = to;
      else if (!found || found.to < $from.pos) found = { from, to };
    }
    from = to;
  }
  return found ? { mark, ...found } : null;
}

/** Of what is selected, or of the link that the caret is in. `null` takes it away. */
export const setLink =
  (attrs: { href: string; newTab: boolean } | null): Command =>
  (state, dispatch) => {
    const type = markOf(state, 'link');
    const { tr, selection } = state;
    const old = linkAt(state);
    const { from, to } = selection.empty && old ? old : selection;
    tr.removeMark(from, to, type);
    if (attrs) {
      const mark = type.create({ ...attrs, isFile: old?.mark.attrs['isFile'] ?? false });
      if (from !== to) tr.addMark(from, to, mark);
      else tr.replaceSelectionWith(state.schema.text(attrs.href, [mark]), false);
    }
    dispatch?.(tr.scrollIntoView());
    return true;
  };

const toggleTask: Command = (state, dispatch) => {
  const task = closest(
    state.selection.$from,
    (node, pos) => node.type.name === 'task_item' && { pos, done: node.attrs['done'] as boolean },
  );
  if (task) dispatch?.(state.tr.setNodeAttribute(task.pos, 'done', !task.done));
  return !!task;
};

const breakLine: Command = (state, dispatch) => {
  if (!state.selection.$from.parent.inlineContent) return false;
  dispatch?.(state.tr.replaceSelectionWith(nodeOf(state, 'hard_break').create()).scrollIntoView());
  return true;
};

/** Of a list in a cell, or of a table in a list, the inner one. */
export const isInList = (state: EditorState) =>
  closest(state.selection.$from, (node) => (isList(node) ? 'list' : isCell(node) && 'cell')) ===
  'list';

/** What the keys do that write and move. */
export const KEYMAP: Record<string, Command> = {
  Enter: (state, dispatch, view) =>
    chainCommands(
      newlineInCode,
      splitListItem(nodeOf(state, 'task_item'), { done: false }),
      splitListItem(nodeOf(state, 'list_item')),
      createParagraphNear,
      keepDir(liftEmptyBlock),
      // The next paragraph goes on as this one, and a heading is one line.
      splitBlockAs(({ attrs }, atEnd) => {
        const kept = { dir: attrs['dir'] ?? null, align: attrs['align'] ?? null };
        return atEnd ? { type: nodeOf(state, 'paragraph'), attrs: kept } : null;
      }),
    )(state, dispatch, view),
  'Shift-Enter': chainCommands(newlineInCode, breakLine),
  'Mod-Enter': chainCommands(toggleTask, exitCode),
  // Also when an item cannot go further: people who press it again do not want to leave.
  Tab: (state, dispatch, view) =>
    isInList(state)
      ? sinkItem(state, dispatch) || true
      : isTable(state) && nextCellOrRow(state, dispatch, view),
  'Shift-Tab': (state, dispatch) =>
    isInList(state) ? liftItem(state, dispatch) : isTable(state) && previousCell(state, dispatch),
};
