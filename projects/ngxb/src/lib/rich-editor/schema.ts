import { DOMOutputSpec, MarkSpec, Node, NodeSpec, Schema } from 'prosemirror-model';
import { ɵisSafeImage, ɵisSafeLink } from '@whiteink/ngxb';
import type { BsRichEditorDir } from './types';

export type Align = 'center' | 'end' | 'justify';

/** Classes that a text may have. Whatever else is pasted is left out. */
export interface Palette {
  colors: readonly string[];
  highlights: readonly string[];
}

const ALIGN_CLASSES: Record<Align, string> = {
  center: 'text-center',
  end: 'text-end',
  // Bootstrap has none for this.
  justify: 'ngxb-justify',
};
const LANGUAGE = /(?:^|\s)(?:language|lang)-([\w+#.-]+)/;

const dirOf = (element: HTMLElement): BsRichEditorDir | null => {
  const dir = element.getAttribute('dir')?.toLowerCase();
  return dir === 'ltr' || dir === 'rtl' || dir === 'auto' ? dir : null;
};
const alignOf = (element: HTMLElement): Align | null => {
  for (const [align, name] of Object.entries(ALIGN_CLASSES))
    if (element.classList.contains(name)) return align as Align;
  // As other editors write it. What is at the side where the text begins needs nothing.
  const written = element.style.textAlign || element.getAttribute('align');
  if (written === 'center' || written === 'justify' || written === 'end') return written;
  const isRtl = (element.style.direction || dirOf(element)) === 'rtl';
  return written === (isRtl ? 'left' : 'right') ? 'end' : null;
};
/** Angular's sanitizer keeps the attributes in this order, so the text stays the same. */
const blockAttrs = ({ attrs }: Node) => ({
  dir: attrs['dir'] as string | null,
  class: attrs['align'] ? ALIGN_CLASSES[attrs['align'] as Align] : null,
});
const numberOf = (element: Element, name: string, least = 1): number | null => {
  const value = Number.parseInt(element.getAttribute(name) ?? '', 10);
  return value >= least ? value : null;
};

const DIR = { dir: { default: null } };
const BLOCK = { ...DIR, align: { default: null } };
const readBlock = (element: HTMLElement) => ({ dir: dirOf(element), align: alignOf(element) });

const cell = (tag: 'td' | 'th'): NodeSpec => ({
  content: 'block+',
  tableRole: tag === 'td' ? 'cell' : 'header_cell',
  isolating: true,
  attrs: {
    ...BLOCK,
    colspan: { default: 1 },
    rowspan: { default: 1 },
    // Only for prosemirror-tables: widths would need `style`.
    colwidth: { default: null },
  },
  parseDOM: [
    {
      tag,
      getAttrs: (element) => ({
        ...readBlock(element),
        colspan: numberOf(element, 'colspan') ?? 1,
        rowspan: numberOf(element, 'rowspan') ?? 1,
      }),
    },
  ],
  toDOM: (node) => {
    const { colspan, rowspan } = node.attrs;
    const spans = { colspan: colspan > 1 ? colspan : null, rowspan: rowspan > 1 ? rowspan : null };
    return [tag, { ...spans, ...blockAttrs(node) }, 0];
  },
});

const NODES = {
  doc: { content: 'block+' },
  paragraph: {
    content: 'inline*',
    group: 'block',
    attrs: BLOCK,
    parseDOM: [{ tag: 'p', getAttrs: readBlock }],
    toDOM: (node) => ['p', blockAttrs(node), 0],
  },
  heading: {
    content: 'inline*',
    group: 'block',
    defining: true,
    attrs: { ...BLOCK, level: { default: 1 } },
    parseDOM: [1, 2, 3, 4, 5, 6].map((level) => ({
      tag: `h${level}`,
      getAttrs: (element: HTMLElement) => ({ ...readBlock(element), level }),
    })),
    toDOM: (node) => [`h${node.attrs['level']}`, blockAttrs(node), 0],
  },
  blockquote: {
    content: 'block+',
    group: 'block',
    defining: true,
    attrs: DIR,
    parseDOM: [{ tag: 'blockquote', getAttrs: (element) => ({ dir: dirOf(element) }) }],
    toDOM: ({ attrs }) => ['blockquote', { dir: attrs['dir'] }, 0],
  },
  code_block: {
    content: 'text*',
    group: 'block',
    marks: '',
    code: true,
    defining: true,
    attrs: { language: { default: '' } },
    parseDOM: [
      {
        tag: 'pre',
        preserveWhitespace: 'full',
        getAttrs: (element) => {
          const { className = '' } = element.querySelector('code') ?? {};
          return { language: LANGUAGE.exec(`${className} ${element.className}`)?.[1] ?? '' };
        },
      },
    ],
    toDOM: ({ attrs }) => {
      const { language } = attrs;
      return [
        'pre',
        { dir: 'ltr' },
        ['code', { class: language ? `language-${language}` : null }, 0],
      ];
    },
  },
  horizontal_rule: {
    group: 'block',
    parseDOM: [{ tag: 'hr' }],
    toDOM: () => ['hr'],
  },
  /** Always a block of its own. The caption is a plain text. */
  image: {
    group: 'block',
    draggable: true,
    attrs: {
      ...BLOCK,
      src: {},
      alt: { default: '' },
      width: { default: null },
      height: { default: null },
      href: { default: null },
      caption: { default: '' },
    },
    parseDOM: [
      {
        tag: 'figure',
        // It is a block without contents. A figure with something else in it is only its parts.
        getAttrs: (figure) => {
          const image = figure.querySelector('img');
          if (!image || figure.querySelector('table, pre')) return false;
          const caption = figure.querySelector('figcaption')?.textContent ?? '';
          return readImage(image, { ...readBlock(figure), caption: caption.trim() });
        },
      },
      { tag: 'img', getAttrs: (image) => readImage(image as HTMLImageElement) },
    ],
    toDOM: (node) => {
      const { src, alt, width, height, href, caption } = node.attrs;
      const { dir, class: align } = blockAttrs(node);
      const image: DOMOutputSpec = ['img', { src, alt, width, height }];
      return [
        'figure',
        { dir, class: align ? `figure ${align}` : 'figure' },
        href ? ['a', { href }, image] : image,
        ...(caption ? [['figcaption', { dir: 'auto', class: 'figure-caption' }, caption]] : []),
      ] as unknown as DOMOutputSpec;
    },
  },
  bullet_list: {
    content: 'list_item+',
    group: 'block list',
    attrs: DIR,
    parseDOM: [{ tag: 'ul', getAttrs: (element) => ({ dir: dirOf(element) }) }],
    toDOM: ({ attrs }) => ['ul', { dir: attrs['dir'] }, 0],
  },
  ordered_list: {
    content: 'list_item+',
    group: 'block list',
    attrs: { ...DIR, start: { default: 1 } },
    parseDOM: [
      {
        tag: 'ol',
        getAttrs: (element) => ({
          dir: dirOf(element),
          start: numberOf(element, 'start', 0) ?? 1,
        }),
      },
    ],
    toDOM: ({ attrs }) => {
      const start = attrs['start'] === 1 ? null : attrs['start'];
      return ['ol', { dir: attrs['dir'], start }, 0];
    },
  },
  list_item: {
    content: 'block+',
    defining: true,
    parseDOM: [{ tag: 'li' }],
    toDOM: () => ['li', 0],
  },
  /** No `<input>`: sanitizers take them out. The boxes are markers of the list. */
  task_list: {
    content: 'task_item+',
    group: 'block list',
    attrs: DIR,
    parseDOM: [
      { tag: 'ul.ngxb-tasks', priority: 60, getAttrs: (element) => ({ dir: dirOf(element) }) },
    ],
    toDOM: ({ attrs }) => ['ul', { dir: attrs['dir'], class: 'ngxb-tasks' }, 0],
  },
  task_item: {
    content: 'block+',
    defining: true,
    attrs: { done: { default: false } },
    parseDOM: [
      {
        tag: 'li',
        priority: 60,
        context: 'task_list/',
        getAttrs: (element) => ({ done: element.classList.contains('ngxb-done') }),
      },
    ],
    toDOM: ({ attrs }) => ['li', { class: attrs['done'] ? 'ngxb-done' : null }, 0],
  },
  table: {
    content: 'table_row+',
    tableRole: 'table',
    isolating: true,
    group: 'block',
    attrs: DIR,
    parseDOM: [{ tag: 'table', getAttrs: (element) => ({ dir: dirOf(element) }) }],
    toDOM: ({ attrs }) => [
      'div',
      { class: 'table-responsive' },
      ['table', { dir: attrs['dir'], class: 'table' }, ['tbody', 0]],
    ],
  },
  table_row: {
    content: '(table_cell | table_header)*',
    tableRole: 'row',
    parseDOM: [{ tag: 'tr' }],
    toDOM: () => ['tr', 0],
  },
  table_cell: cell('td'),
  table_header: cell('th'),
  text: { group: 'inline' },
  hard_break: {
    inline: true,
    group: 'inline',
    selectable: false,
    // Becomes a new line when a paragraph becomes code.
    linebreakReplacement: true,
    parseDOM: [{ tag: 'br' }],
    toDOM: () => ['br'],
  },
} satisfies Record<string, NodeSpec>;

function readImage(image: HTMLImageElement, more: Record<string, unknown> = {}) {
  const src = image.getAttribute('src');
  if (!src || !ɵisSafeImage(src)) return false;
  const href = image.closest('a')?.getAttribute('href');
  return {
    ...more,
    src,
    alt: image.getAttribute('alt') ?? '',
    width: numberOf(image, 'width'),
    height: numberOf(image, 'height'),
    href: href && ɵisSafeLink(href) ? href : null,
  };
}

/** Of the first class of the list that the element has. */
const classMark = (tag: 'span' | 'mark', classes: readonly string[]): MarkSpec => ({
  attrs: { class: { default: null } },
  parseDOM: [
    {
      tag,
      consuming: false,
      getAttrs: (element) => {
        const found = classes.find((name) => name && element.classList.contains(name));
        return found ? { class: found } : tag === 'mark' ? { class: null } : false;
      },
    },
  ],
  toDOM: ({ attrs }) => [tag, { class: attrs['class'] }, 0],
});
const simple = (tag: string, ...rules: NonNullable<MarkSpec['parseDOM']>[number][]): MarkSpec => ({
  parseDOM: [{ tag }, ...rules],
  toDOM: () => [tag, 0],
});

const marks = ({ colors, highlights }: Palette) =>
  ({
    link: {
      attrs: { href: {}, newTab: { default: false }, isFile: { default: false } },
      inclusive: false,
      parseDOM: [
        {
          tag: 'a[href]',
          getAttrs: (link) => {
            const href = link.getAttribute('href')!;
            const newTab = link.getAttribute('target') === '_blank';
            return ɵisSafeLink(href) && { href, newTab, isFile: link.hasAttribute('download') };
          },
        },
      ],
      toDOM: ({ attrs }) => {
        const { href, newTab, isFile } = attrs;
        const others = newTab ? { target: '_blank', rel: 'noopener noreferrer' } : {};
        return ['a', { href, ...others, download: isFile ? '' : null }, 0];
      },
    },
    /** For a part of a line that goes the other way. */
    direction: {
      attrs: { dir: {} },
      excludes: 'direction isolate',
      parseDOM: [
        {
          tag: 'span[dir]',
          consuming: false,
          getAttrs: (element) => {
            const dir = dirOf(element);
            return dir && dir !== 'auto' ? { dir } : false;
          },
        },
      ],
      toDOM: ({ attrs }) => ['span', { dir: attrs['dir'] }, 0],
    },
    isolate: { ...simple('bdi'), excludes: 'direction isolate' },
    highlight: classMark('mark', highlights),
    color: classMark('span', colors),
    strong: simple(
      'strong',
      { tag: 'b:not([style*="font-weight:normal"], [style*="font-weight: normal"])' },
      { style: 'font-weight', getAttrs: (value) => /^(bold(er)?|[6-9]\d\d)$/.test(value) && null },
    ),
    em: simple('em', { tag: 'i' }, { style: 'font-style=italic' }),
    underline: simple('u', { style: 'text-decoration=underline' }),
    strike: simple(
      's',
      { tag: 'del' },
      { tag: 'strike' },
      { style: 'text-decoration=line-through' },
    ),
    subscript: {
      ...simple('sub', { style: 'vertical-align=sub' }),
      excludes: 'subscript superscript',
    },
    superscript: {
      ...simple('sup', { style: 'vertical-align=super' }),
      excludes: 'subscript superscript',
    },
    code: {
      parseDOM: [{ tag: 'code' }, { tag: 'kbd' }, { tag: 'samp' }],
      toDOM: () => ['code', { dir: 'ltr' }, 0],
    },
  }) satisfies Record<string, MarkSpec>;

export type NodeName = keyof typeof NODES;
export type MarkName = keyof ReturnType<typeof marks>;
export type EditorSchema = Schema<NodeName, MarkName>;

/** Its rules decide what a value may hold. Whatever they do not know is left out. */
export const createSchema = (palette: Palette): EditorSchema =>
  new Schema({ nodes: NODES, marks: marks(palette) });
