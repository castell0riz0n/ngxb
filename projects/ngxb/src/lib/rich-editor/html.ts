import { DOMParser as Reader, DOMSerializer, Node, ResolvedPos, Slice } from 'prosemirror-model';
import { Transform } from 'prosemirror-transform';
import type { EditorSchema } from './schema';
import type { BsRichEditorDir } from './types';

interface TrustedPolicy {
  createHTML(text: string): string;
}
let policy: TrustedPolicy | undefined;

/** Reads a text without running or loading anything of it. */
export function readInert(text: string): Document {
  const { trustedTypes } = window as {
    trustedTypes?: { createPolicy: (...args: unknown[]) => TrustedPolicy };
  };
  policy ??= trustedTypes?.createPolicy('ngxb-rich-editor', { createHTML: (html: string) => html });
  return new DOMParser().parseFromString(policy?.createHTML(text) ?? text, 'text/html');
}

const STRONG = /[\p{L}]/u;
const RTL =
  /[\p{Script=Arabic}\p{Script=Hebrew}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Adlam}]/u;

/** Where a text begins, by its first letter, as browsers decide for `dir="auto"`. */
export function directionOf(text: string): 'ltr' | 'rtl' | null {
  const first = STRONG.exec(text)?.[0];
  return first ? (RTL.test(first) ? 'rtl' : 'ltr') : null;
}

/** What says the direction of the text in a node: the text itself, or a block around it. */
export const ownsDir = (node: Node, parent: Node | null): boolean =>
  !!node.type.spec.attrs?.['dir'] && (!node.isTextblock || parent?.type.name === 'doc');

/**
 * Which directions have to be another one. A block says its own. One in a list, a quote or a cell
 * says none, because `dir="auto"` of what is around it does not look into what says its own.
 */
export function wrongDirs(
  doc: Node,
  fallback: BsRichEditorDir,
): { pos: number; dir: string | null }[] {
  const wrong: { pos: number; dir: string | null }[] = [];
  doc.descendants((node, pos, parent) => {
    if (!node.type.spec.attrs?.['dir']) return;
    const { dir } = node.attrs;
    if (!ownsDir(node, parent)) {
      if (dir) wrong.push({ pos, dir: null });
    } else if (!dir && node.type.name !== 'image') {
      const isTable = node.type.name === 'table';
      const isCell = node.type.spec['tableRole']?.endsWith('cell');
      wrong.push({
        pos,
        dir: isTable ? (directionOf(node.textContent) ?? 'ltr') : isCell ? 'auto' : fallback,
      });
    }
  });
  return wrong;
}

/** Behind these, nobody could write on: there is no line to put the caret in. */
export const needsLineAfter = (node: Node | null): boolean =>
  ['table', 'image', 'horizontal_rule', 'code_block'].includes(node?.type.name ?? '');

/** Whether the last line is only there to write on in. It is not a part of the value. */
export const hasAddedLine = (doc: Node): boolean =>
  isEmptyLine(doc.child(doc.childCount - 1)) && needsLineAfter(doc.maybeChild(doc.childCount - 2));

export function parseHtml(schema: EditorSchema, text: string, dir: BsRichEditorDir): Node {
  const { body } = readInert(text);
  tidy(body);
  const doc = Reader.fromSchema(schema).parse(body);
  const transform = new Transform(doc);
  for (const wrong of wrongDirs(doc, dir)) transform.setNodeAttribute(wrong.pos, 'dir', wrong.dir);
  if (needsLineAfter(transform.doc.lastChild))
    transform.insert(transform.doc.content.size, schema.nodes.paragraph.create({ dir }));
  return transform.doc;
}

/** For a place in the text. A few words stay in the line. */
export function sliceOf(schema: EditorSchema, text: string, context: ResolvedPos): Slice {
  const { body } = readInert(text);
  tidy(body);
  return Reader.fromSchema(schema).parseSlice(body, { context });
}

/** Changes what the rules of the schema cannot say. Also for what is pasted. */
export function tidy(body: HTMLElement): void {
  // They hold the line of an empty paragraph open, and are no line of their own.
  for (const br of body.querySelectorAll('br'))
    if (
      !br.previousSibling &&
      !br.nextSibling &&
      br.parentElement!.matches('p, h1, h2, h3, h4, h5, h6, li, td, th, div')
    )
      br.remove();
  // A picture is a block, so the text behind it begins a new line.
  for (const image of body.querySelectorAll('img')) {
    const { nextSibling } = image;
    if (nextSibling instanceof Text) nextSibling.data = nextSibling.data.trimStart();
  }
  // Tasks as GitHub and others write them.
  for (const box of body.querySelectorAll<HTMLInputElement>('li input[type="checkbox"]')) {
    const item = box.closest('li')!;
    item.parentElement!.classList.add('ngxb-tasks');
    item.classList.toggle('ngxb-done', box.hasAttribute('checked'));
  }
}

export const isEmptyLine = (node: Node): boolean =>
  node.type.name === 'paragraph' && !node.content.size;
export const isEmptyDoc = (doc: Node): boolean => doc.childCount === 1 && isEmptyLine(doc.child(0));

/** Nothing at all for an empty document, so that `Validators.required` works. */
export function toHtml(doc: Node): string {
  if (isEmptyDoc(doc)) return '';
  const { size } = doc.content;
  const content = hasAddedLine(doc)
    ? doc.content.cut(0, size - doc.lastChild!.nodeSize)
    : doc.content;
  const inert = document.implementation.createHTMLDocument('');
  const box = inert.createElement('div');
  DOMSerializer.fromSchema(doc.type.schema).serializeFragment(content, { document: inert }, box);
  // `<li><p>a</p></li>` is `<li>a</li>`, and the same for cells.
  for (const paragraph of box.querySelectorAll(
    'li > p:first-child, td > p:only-child, th > p:only-child',
  )) {
    const isTight = [...paragraph.parentElement!.children]
      .slice(1)
      .every((other) => other.matches('ul, ol'));
    if (isTight && !paragraph.attributes.length) paragraph.replaceWith(...paragraph.childNodes);
  }
  // An empty line would have no height.
  for (const block of box.querySelectorAll('p:empty')) block.append(inert.createElement('br'));
  for (const table of box.querySelectorAll('table'))
    for (const [index, row] of [...table.rows].entries())
      for (const header of row.querySelectorAll('th')) header.scope = index ? 'row' : 'col';
  keepSpaces(box);
  return box.innerHTML;
}

/** Browsers draw several spaces as one. */
function keepSpaces(box: HTMLElement): void {
  const texts = box.ownerDocument.createTreeWalker(box, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const text = texts.currentNode as Text;
    if (text.data.includes('  ') && !text.parentElement!.closest('pre'))
      text.data = text.data.replace(/ {2}/g, ' \u00a0');
  }
}

/** The text alone, with a line for each block. */
export const textOf = (doc: Node, separator = '\n'): string =>
  doc.textBetween(0, doc.content.size, separator, (leaf) =>
    leaf.type.name === 'hard_break' ? '\n' : '',
  );

const BLOCK_TAG =
  /^<(\/?)(p|h[1-6]|ul|ol|li|blockquote|figure|figcaption|div|table|tbody|tr|td|th|hr|pre)\b/;

/** Each block on a line of its own, and what is in it further in. For people who read the source. */
export function prettify(html: string): string {
  const lines: string[] = [];
  let depth = 0;
  // `<pre>` keeps every space, so it stays in one piece.
  for (const part of html.split(/(<pre\b[^]*?<\/pre>|<\/?[a-z][^>]*>)/).filter(Boolean)) {
    const [, isEnd, name] = BLOCK_TAG.exec(part) ?? [];
    const last = lines.length - 1;
    if (!name) {
      if (last < 0) lines.push(part);
      else lines[last] += part;
      continue;
    }
    if (isEnd) depth--;
    const hasOnlyText = isEnd && lines[last].trimStart().startsWith(`<${name}`);
    if (hasOnlyText) lines[last] += part;
    else lines.push('  '.repeat(depth) + part);
    if (!isEnd && name !== 'hr' && name !== 'pre') depth++;
  }
  return lines.join('\n');
}

/** Where no document can be read, as on a server. Good enough to count with. */
export const roughTextOf = (html: string): string =>
  html
    .replace(/<[^>]*>/g, ' ')
    .replace(/&(?:#\d+|\w+);/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
