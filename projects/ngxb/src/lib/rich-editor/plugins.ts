import { baseKeymap } from 'prosemirror-commands';
import { history } from 'prosemirror-history';
import { keymap } from 'prosemirror-keymap';
import { Plugin, PluginKey, Transaction } from 'prosemirror-state';
import { Decoration, DecorationSet } from 'prosemirror-view';
import { KEYMAP } from './commands';
import {
  directionOf,
  hasAddedLine,
  isEmptyDoc,
  isEmptyLine,
  needsLineAfter,
  wrongDirs,
} from './html';
import type { BsRichEditorDir } from './types';

/** Keeps the rules of the document, whatever has changed it. */
const keepRules = (dir: () => BsRichEditorDir) =>
  new Plugin({
    appendTransaction: (transactions, old, { doc, schema, selection, tr }) => {
      if (!transactions.some(({ docChanged }) => docChanged)) return null;
      for (const wrong of wrongDirs(doc, dir())) tr.setNodeAttribute(wrong.pos, 'dir', wrong.dir);
      if (needsLineAfter(doc.lastChild))
        tr.insert(doc.content.size, schema.node('paragraph', { dir: dir() }));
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
 * line before, or as the page.
 */
const guessDirection = (pageDir: () => string) =>
  new Plugin({
    props: {
      decorations: ({ doc }) => {
        const found: Decoration[] = [];
        let last: string | null = null;
        doc.forEach((node, pos) => {
          const text = node.textContent;
          const { dir } = node.attrs;
          if (dir === 'auto' && !text && !node.isAtom)
            found.push(
              Decoration.node(pos, pos + node.nodeSize, {
                style: `direction: ${last ?? pageDir()}`,
              }),
            );
          last = (dir === 'auto' ? directionOf(text) : dir) ?? last;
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
}

export const pluginsOf = ({ dir, pageDir, placeholder }: PluginOptions): Plugin[] => [
  history(),
  keymap(KEYMAP),
  keymap(baseKeymap),
  keepRules(dir),
  guessDirection(pageDir),
  showPlaceholder(placeholder),
  holdPlaces(),
];
