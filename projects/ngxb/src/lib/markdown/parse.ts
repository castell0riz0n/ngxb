import { ɵisSafeImage, ɵisSafeLink } from '@whiteink/ngxb';
import { Marked } from 'marked';
import type { Token, Tokens, TokenizerAndRendererExtension } from 'marked';
import { decodeEntities } from './entities';
import type { BsMarkdownCallout, BsMarkdownHeading } from './types';

type Direction = 'ltr' | 'rtl' | null;

export interface MarkdownCell {
  align: 'center' | 'end' | null;
  children: MarkdownNode[];
}

/** What the template draws. All texts are as people see them, and all addresses are harmless. */
export type MarkdownNode =
  | { type: 'text' | 'code'; text: string }
  | { type: 'br' | 'hr' }
  | { type: 'strong' | 'em' | 'del' | 'paragraph'; children: MarkdownNode[] }
  | ({ type: 'heading'; children: MarkdownNode[] } & BsMarkdownHeading)
  | { type: 'link'; href: string; title: string | null; children: MarkdownNode[] }
  | { type: 'image'; src: string; title: string | null; alt: string; isLinked: boolean }
  | { type: 'fence'; code: string; lang: string }
  | { type: 'math'; tex: string; isBlock: boolean }
  /** Not harmless: for Angular’s sanitizer. */
  | { type: 'html'; html: string }
  | { type: 'quote'; direction: Direction; children: MarkdownNode[] }
  | {
      type: 'callout';
      kind: BsMarkdownCallout;
      direction: Direction;
      children: MarkdownNode[];
    }
  | {
      type: 'list';
      direction: Direction;
      /** Some items go the other way than the list. */
      isMixed: boolean;
      isOrdered: boolean;
      start: number;
      items: { isDone: boolean | null; children: MarkdownNode[] }[];
    }
  | { type: 'table'; direction: Direction; head: MarkdownCell[]; rows: MarkdownCell[][] };

export interface ParseOptions {
  html: 'escape' | 'sanitize';
  breaks: boolean;
  math: boolean;
  idPrefix: string;
}

const RTL =
  /[\u200f\p{Script=Hebrew}\p{Script=Arabic}\p{Script=Syriac}\p{Script=Thaana}\p{Script=Nko}\p{Script=Adlam}]/u;

/** By the first letter, as `dir="auto"` does it. */
function directionOf(text: string): Direction {
  const [letter] = /[\p{L}\u200e\u200f]/u.exec(text) ?? [];
  return letter ? (RTL.test(letter) ? 'rtl' : 'ltr') : null;
}

/** What is read of it. `withCode` is false for the direction, since code has its own. */
function textOf(nodes: readonly MarkdownNode[], withCode = true): string {
  return nodes
    .map((node): string => {
      if (node.type === 'text') return node.text;
      if (node.type === 'code') return withCode ? node.text : '';
      if (node.type === 'br') return ' ';
      if (node.type === 'image') return withCode ? node.alt : '';
      if (node.type === 'list') {
        return node.items.map(({ children }) => textOf(children, withCode)).join(' ');
      }
      if (node.type === 'table') {
        return [node.head, ...node.rows]
          .flat()
          .map(({ children }) => textOf(children, withCode))
          .join(' ');
      }
      return 'children' in node ? textOf(node.children, withCode) : '';
    })
    .join('');
}
const directionIn = (nodes: readonly MarkdownNode[]) => directionOf(textOf(nodes, false));

/** Inside of raw HTML, a formula stays what somebody typed. */
const renderer = ({ raw }: Tokens.Generic): string =>
  raw.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** `$x$` in a line, and `$$` around one or more. A price such as $5 is none. */
const MATH: TokenizerAndRendererExtension[] = [
  {
    name: 'mathBlock',
    level: 'block',
    renderer,
    start: (source) => source.match(/^\$\$/m)?.index,
    tokenizer: (source) => {
      const match = /^\$\$\s*([^]+?)\s*\$\$[ \t]*(?:\n+|$)/.exec(source);
      return match ? { type: 'mathBlock', raw: match[0], text: match[1] } : undefined;
    },
  },
  {
    name: 'math',
    level: 'inline',
    renderer,
    start: (source) => source.indexOf('$'),
    tokenizer: (source) => {
      const match = /^\$(?![\s$])((?:\\.|[^\\$\n])*?[^\s\\$])\$(?!\d)/.exec(source);
      return match ? { type: 'math', raw: match[0], text: match[1] } : undefined;
    },
  },
];

const readers = new Map<string, Marked>();
function readerFor(breaks: boolean, math: boolean): Marked {
  const key = `${breaks} ${math}`;
  let reader = readers.get(key);
  if (!reader) {
    reader = new Marked({ gfm: true, breaks }, math ? { extensions: MATH } : {});
    readers.set(key, reader);
  }
  return reader;
}

/** How many elements a piece of HTML leaves open. */
function openTags(html: string): number {
  const VOID = /^(?:area|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i;
  let open = 0;
  for (const [, end, name, close] of html
    .replace(/<!--[^]*?-->/g, '')
    .matchAll(/<(\/?)([a-z][\w-]*)(?:"[^"]*"|'[^']*'|[^'">])*?(\/?)>/gi)) {
    if (end) open--;
    else if (!close && !VOID.test(name)) open++;
  }
  return open;
}

/** Changes a text into what the template draws, with what stands in its table of contents. */
export function parseMarkdown(
  source: string,
  { html, breaks, math, idPrefix }: ParseOptions,
): { nodes: MarkdownNode[]; toc: BsMarkdownHeading[] } {
  const reader = readerFor(breaks, math);
  const toc: BsMarkdownHeading[] = [];
  const ids = new Set<string>();
  let isInLink = false;

  const hasHtml = (token: Token): boolean => {
    let isFound = false;
    reader.walkTokens([token], ({ type }) => {
      if (type === 'html') isFound = true;
    });
    return isFound;
  };

  const idOf = (text: string): string => {
    const name = text
      .toLowerCase()
      .replace(/[^\p{L}\p{M}\p{N}\s_-]/gu, '')
      .trim()
      .replace(/\s+/g, '-');
    const base = idPrefix + (name || 'section');
    let id = base;
    for (let count = 1; ids.has(id); count++) id = `${base}-${count}`;
    ids.add(id);
    return id;
  };

  /** Neighbours that are both text become one. */
  const read = (tokens: readonly Token[] = []): MarkdownNode[] => {
    const nodes: MarkdownNode[] = [];
    for (const node of tokens.flatMap(readOne)) {
      const last = nodes.at(-1);
      if (node.type === 'text' && last?.type === 'text') last.text += node.text;
      else nodes.push(node);
    }
    return nodes;
  };

  /** Raw HTML can begin in one block and end in a later one. */
  const readBlocks = (tokens: readonly Token[]): MarkdownNode[] => {
    if (html === 'escape') return read(tokens);
    const nodes: MarkdownNode[] = [];
    for (let i = 0; i < tokens.length; i++) {
      if (!hasHtml(tokens[i])) {
        nodes.push(...readOne(tokens[i]));
        continue;
      }
      const piece = [tokens[i]];
      let open = tokens[i].type === 'html' ? openTags(tokens[i].raw) : 0;
      while (open > 0 && i + 1 < tokens.length) {
        piece.push(tokens[++i]);
        if (tokens[i].type === 'html') open += openTags(tokens[i].raw);
      }
      nodes.push({ type: 'html', html: reader.parser(piece) });
    }
    return nodes;
  };

  const readCell = ({ tokens, align }: Tokens.TableCell): MarkdownCell => ({
    align: align === 'right' ? 'end' : align === 'center' ? 'center' : null,
    children: read(tokens),
  });

  const readQuote = (tokens: Token[]): MarkdownNode => {
    const children = read(tokens);
    const direction = directionIn(children);
    const [first, ...others] = children;
    if (first?.type === 'paragraph' && first.children[0]?.type === 'text') {
      const [{ text }, ...rest] = first.children;
      const mark = /^\[!(note|tip|important|warning|caution)\][ \t]*(?:\n|$)/i.exec(text);
      if (mark && (mark[0].endsWith('\n') || !rest.length || rest[0].type === 'br')) {
        const kind = mark[1].toLowerCase() as BsMarkdownCallout;
        const left = text.slice(mark[0].length);
        const line = [
          ...(left ? [{ type: 'text' as const, text: left }] : []),
          ...(rest[0]?.type === 'br' ? rest.slice(1) : rest),
        ];
        const body = line.length ? [{ ...first, children: line }, ...others] : others;
        return { type: 'callout', kind, direction: directionIn(body), children: body };
      }
    }
    return { type: 'quote', direction, children };
  };

  const readList = ({ ordered, start, items }: Tokens.List): MarkdownNode => {
    const all = items.map(({ task, checked, tokens }) => ({
      isDone: task ? !!checked : null,
      children: read(tokens),
    }));
    const directions = all.map(({ children }) => directionIn(children)).filter(Boolean);
    const direction = directions[0] ?? null;
    const isMixed = directions.some((other) => other !== direction);
    return {
      type: 'list',
      direction,
      isMixed,
      isOrdered: ordered,
      start: start === '' ? 1 : start,
      items: all,
    };
  };

  const readOne = (token: Token): MarkdownNode[] => {
    switch (token.type) {
      case 'text':
        return token.tokens
          ? read(token.tokens)
          : [{ type: 'text', text: decodeEntities(token.text) }];
      case 'escape':
        return [{ type: 'text', text: token.text }];
      case 'html':
        // In a line it is one tag, and here it stays what somebody typed.
        if (/^\s*<!--[^]*?-->\s*$/.test(token.raw)) return [];
        if (!token['block']) return [{ type: 'text', text: token.raw }];
        return [{ type: 'paragraph', children: [{ type: 'text', text: token.raw.trim() }] }];
      case 'codespan':
        return [{ type: 'code', text: token.text }];
      case 'br':
      case 'hr':
        return [{ type: token.type }];
      case 'strong':
      case 'em':
      case 'del':
      case 'paragraph':
        return [{ type: token.type, children: read(token.tokens) }];
      case 'heading': {
        const children = read(token.tokens);
        const text = textOf(children).trim();
        const level = token['depth'] as BsMarkdownHeading['level'];
        const heading = { id: idOf(text), level, text };
        toc.push(heading);
        return [{ type: 'heading', ...heading, children }];
      }
      case 'link': {
        const { href, title, autolink, tokens } = token as Tokens.Link;
        const address = autolink ? href : decodeEntities(href);
        isInLink = true;
        const children = autolink ? [{ type: 'text' as const, text: token['text'] }] : read(tokens);
        isInLink = false;
        if (!ɵisSafeLink(address)) return children;
        return [
          { type: 'link', href: address, title: title ? decodeEntities(title) : null, children },
        ];
      }
      case 'image': {
        const { href, title, tokens } = token as Tokens.Image;
        const src = decodeEntities(href);
        const alt = textOf(read(tokens));
        if (!ɵisSafeImage(src)) return [{ type: 'text', text: alt }];
        return [
          {
            type: 'image',
            src,
            alt,
            title: title ? decodeEntities(title) : null,
            isLinked: isInLink,
          },
        ];
      }
      case 'code': {
        const [lang] = decodeEntities(token['lang'] ?? '').split(/\s+/);
        return [{ type: 'fence', code: token['text'], lang }];
      }
      case 'math':
      case 'mathBlock':
        return [{ type: 'math', tex: token['text'], isBlock: token.type === 'mathBlock' }];
      case 'blockquote':
        return [readQuote(token.tokens ?? [])];
      case 'list':
        return [readList(token as Tokens.List)];
      case 'table': {
        const { header, rows } = token as Tokens.Table;
        const [head, body] = [header.map(readCell), rows.map((row) => row.map(readCell))];
        const all = [head, ...body].flat().flatMap(({ children }) => children);
        return [{ type: 'table', direction: directionIn(all), head, rows: body }];
      }
      // `space`, `def` and the `checkbox` that a task has beside its own `checked`.
      default:
        return [];
    }
  };

  return { nodes: readBlocks(reader.lexer(source)), toc };
}
