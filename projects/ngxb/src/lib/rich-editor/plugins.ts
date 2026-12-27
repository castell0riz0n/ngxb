import { baseKeymap } from 'prosemirror-commands';
import { history } from 'prosemirror-history';
import { InputRule, inputRules, undoInputRule } from 'prosemirror-inputrules';
import { keymap } from 'prosemirror-keymap';
import type { Node } from 'prosemirror-model';
import { EditorState, Plugin, PluginKey, Selection, Transaction } from 'prosemirror-state';
import { tableEditing } from 'prosemirror-tables';
import { Decoration, DecorationSet } from 'prosemirror-view';
import { commandOf, isInList, KEYMAP } from './commands';
import {
  directionOf,
  hasAddedLine,
  isEmptyDoc,
  isEmptyLine,
  needsLineAfter,
  wrongDirs,
} from './html';
import { TABLE_KEYMAP } from './tables';
import type { BsRichEditorDir, BsRichEditorTool } from './types';

/** The directions that are missing, and a line behind what nobody can write in. */
function mend(tr: Transaction, dir: BsRichEditorDir): void {
  const { doc } = tr;
  for (const wrong of wrongDirs(doc, dir)) tr.setNodeAttribute(wrong.pos, 'dir', wrong.dir);
  if (needsLineAfter(doc.lastChild))
    tr.insert(doc.content.size, doc.type.schema.node('paragraph', { dir }));
}

/** Keeps the rules of the document, whatever has changed it. */
const keepRules = (dir: () => BsRichEditorDir) =>
  new Plugin({
    appendTransaction: (transactions, old, { doc, selection, tr }) => {
      if (!transactions.some(({ docChanged }) => docChanged)) return null;
      mend(tr, dir());
      const { size } = doc.content;
      const start = size - doc.lastChild!.nodeSize;
      const isLeftOver =
        hasAddedLine(old.doc) &&
        isEmptyLine(doc.lastChild!) &&
        !needsLineAfter(doc.maybeChild(doc.childCount - 2));
      if (isLeftOver && doc.childCount > 1 && selection.to < start) tr.delete(start, size);
      return tr.docChanged ? tr : null;
    },
  });

/**
 * With `dir="auto"`, browsers put the caret of an empty line on the left. There it goes on as the
 * line before, or as the page. An empty cell goes on as its table.
 */
const guessDirection = (pageDir: () => string) =>
  new Plugin({
    props: {
      decorations: ({ doc }) => {
        const found: Decoration[] = [];
        let last: string | null = null;
        const draw = (node: Node, pos: number, direction: string) =>
          found.push(
            Decoration.node(pos, pos + node.nodeSize, { style: `direction: ${direction}` }),
          );
        doc.forEach((node, pos) => {
          const text = node.textContent;
          const { dir } = node.attrs;
          if (dir === 'auto' && !text && !node.isAtom) draw(node, pos, last ?? pageDir());
          if (node.type.name === 'table')
            node.descendants((cell, at) => {
              if (cell.type.spec['tableRole'] === 'row') return true;
              if (cell.attrs['dir'] === 'auto' && !cell.textContent) draw(cell, pos + 1 + at, dir);
              return false;
            });
          last = (dir === 'auto' ? directionOf(text) : dir) ?? last;
        });
        return DecorationSet.create(doc, found);
      },
    },
  });

/** Signs that people know from elsewhere, at the beginning of a paragraph. */
const signFor = (
  dir: () => BsRichEditorDir,
  sign: RegExp,
  tool: BsRichEditorTool,
  valueOf?: (match: RegExpMatchArray) => number,
) =>
  new InputRule(sign, (state, match, start, end) => {
    if (state.doc.resolve(start).parent.type.name !== 'paragraph' || isInList(state)) return null;
    const tr = state.tr.delete(start, end);
    // The command sees the text without the signs, and both are one step for undo.
    const { doc, selection } = tr;
    const wasDone = commandOf(tool, valueOf?.(match))(
      EditorState.create({ doc, selection }),
      (done) => {
        for (const step of done.steps) tr.step(step);
        tr.setSelection(Selection.near(tr.doc.resolve(done.selection.from)));
      },
    );
    // Here and not later, or Backspace could not give the signs back.
    if (wasDone) mend(tr, dir());
    return wasDone ? tr : null;
  });
const signs = (dir: () => BsRichEditorDir) => [
  signFor(dir, /^(#{1,6})\s$/, 'heading', ([, level]) => level.length),
  signFor(dir, /^[-*]\s$/, 'bulletList'),
  signFor(dir, /^[1۱١][.)]\s$/, 'orderedList'),
  signFor(dir, /^\[ ?\]\s$/, 'taskList'),
  signFor(dir, /^>\s$/, 'quote'),
  signFor(dir, /^```$/, 'codeBlock'),
];

/** Beside each block, for people who write in two directions. */
const showBadges = (badges: () => Record<BsRichEditorDir, string> | null) =>
  new Plugin({
    props: {
      decorations: ({ doc }) => {
        const names = badges();
        if (!names) return null;
        const found: Decoration[] = [];
        doc.forEach(({ attrs, nodeSize }, pos) => {
          const name = names[attrs['dir'] as BsRichEditorDir];
          if (name) found.push(Decoration.node(pos, pos + nodeSize, { 'data-dir-badge': name }));
        });
        return DecorationSet.create(doc, found);
      },
    },
  });

const showPlaceholder = (text: () => string) =>
  new Plugin({
    props: {
      decorations: ({ doc }) => {
        if (!isEmptyDoc(doc) || !text()) return null;
        const attrs = { class: 'is-empty', 'data-placeholder': text() };
        return DecorationSet.create(doc, [Decoration.node(0, doc.content.size, attrs)]);
      },
    },
  });

interface Held {
  id: string;
  pos: number;
  dom: HTMLElement;
}
const HELD = new PluginKey<DecorationSet>('uploads');

/** Shows where files will be that are on their way. They are not in the document. */
const holdPlaces = () =>
  new Plugin<DecorationSet>({
    key: HELD,
    state: {
      init: () => DecorationSet.empty,
      apply: (tr, old) => {
        const { add = [], remove = [] } = (tr.getMeta(HELD) ?? {}) as {
          add?: Held[];
          remove?: string[];
        };
        const held = old.map(tr.mapping, tr.doc);
        return held.remove(held.find(undefined, undefined, ({ id }) => remove.includes(id))).add(
          tr.doc,
          add.map(({ id, pos, dom }) => Decoration.widget(pos, dom, { id, key: id, side: 1 })),
        );
      },
    },
    props: { decorations: (state) => HELD.getState(state) },
  });

export const holdPlace = (tr: Transaction, add: readonly Held[]): Transaction =>
  tr.setMeta(HELD, { add });
export const dropPlace = (tr: Transaction, id: string): Transaction =>
  tr.setMeta(HELD, { remove: [id] });
/** Where the place of a file is by now, or nothing if somebody has deleted it. */
export const placeOf = (
  state: Parameters<typeof HELD.getState>[0],
  id: string,
): number | undefined =>
  HELD.getState(state)?.find(undefined, undefined, (spec) => spec['id'] === id)[0]?.from;

export interface PluginOptions {
  dir: () => BsRichEditorDir;
  pageDir: () => string;
  placeholder: () => string;
  badges: () => Record<BsRichEditorDir, string> | null;
}

export const pluginsOf = ({ dir, pageDir, placeholder, badges }: PluginOptions): Plugin[] => [
  history(),
  inputRules({ rules: signs(dir) }),
  keymap({ Backspace: undoInputRule }),
  keymap(TABLE_KEYMAP),
  keymap(KEYMAP),
  tableEditing(),
  keymap(baseKeymap),
  keepRules(dir),
  guessDirection(pageDir),
  showPlaceholder(placeholder),
  showBadges(badges),
  holdPlaces(),
];
